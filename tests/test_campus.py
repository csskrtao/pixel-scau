"""用真实 Chromium 校验地图。默认检查源码，传入 --offline 检查打包后的单文件。"""
import argparse
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check_paths(page):
    # 直接使用页面生成的碰撞图。检查相邻格、斜线两侧、终点，防止只验证“有路径”。
    result = page.evaluate("""() => {
      const failed=[];
      for(const [name,,,a,b] of sites){
        let {x,y}=spawnPoint;
        if(!navigate(a,b)||!route.length){failed.push(name);continue}
        for(let i=route.length-1;i>=0;i--){
          const [u,v]=route[i];
          if(!free(u,v)||!free(x,v)||!free(u,y)||Math.hypot(x-u,y-v)>Math.SQRT2){
            failed.push(name);break;
          }
          x=u;y=v;
        }
        if(a!==x||b!==y)failed.push(name);
      }
      // 逐条抽查同学的往返线段，防止改了建筑后 NPC 路过墙体。
      for(const {x,y,a,b} of actors){
        const n=Math.ceil(Math.hypot(x-a,y-b)*8);
        for(let j=0;j<=n;j++)if(!free(x+(a-x)*j/n,y+(b-y)*j/n)){
          failed.push([x,y,a,b]);break;
        }
      }
      const island=walkCost.indexOf(1);
      const blocked=!navigate(-1,1)&&!navigate(W,1)&&
        (island<0||!navigate(island%W,Math.floor(island/W)));
      return {failed,blocked,count:sites.length};
    }""")
    assert result["blocked"] and not result["failed"] and result["count"] > 0, result
    print(f"通过 {result['count']} 条地标路线及地图边界检查")


def check_catalog(page):
    # 每个地标用原名搜索都应当排在首项，尤其是被其他长名称包含的地标。
    assert page.evaluate("sites.every(([n])=>findSites(n,'全部')[0]?.name===n)")
    page.click("#catalog")
    for query, expected in [
        ("15号楼", "15号楼"), ("45号楼", "45号楼"), ("5号楼", "五号楼 · 校史馆"),
        ("嵩山４３ａ", "嵩山43A栋"), ("华山1", "华山1栋"), ("三教", "第三教学楼"),
        ("启林49栋", "启林北49栋"), ("农业工程实验楼", "農業工程實驗樓"),
        ("华山宿舍区1号楼", "华山1栋"),
    ]:
        page.fill("#search", query)
        assert page.locator(".list button").first.inner_text() == expected, query
    for key in ["宿舍", "公寓"]:
        page.fill("#search", key)
        assert page.locator(".list button").count() == page.evaluate(
            "sites.filter(s=>s[5]==='住宿').length"
        )
    page.fill("#search", "体育馆")
    page.locator("#categories").get_by_text("运动", exact=True).click()
    assert "田家炳体育馆" in page.locator(".list").inner_text()
    page.press("#search", "Enter")
    page.click("#back")
    assert page.input_value("#search") == "体育馆"
    assert page.locator('#categories [aria-pressed="true"]').inner_text() == "运动"
    page.click("#close")


def check_sprint(page):
    # 从同一位置推进固定时长，避免实际渲染帧率影响速度比较。
    def distance():
        return page.evaluate("""()=>{
          Object.assign(player,spawnPoint);
          move(.02);
          return Math.hypot(player.x-spawnPoint.x,player.y-spawnPoint.y);
        }""")

    # 在浏览模式先按 Shift，再按 W，切换模式后第一步就应加速。
    page.keyboard.down("ShiftLeft")
    assert page.evaluate("!walking")
    page.keyboard.down("KeyW")
    fast = distance()
    page.keyboard.up("ShiftLeft")
    normal = distance()
    assert normal > 0 and abs(fast - 2 * normal) < 1e-6, (fast, normal)
    # 移动中再按右 Shift，斜向移动也保持两倍速度。
    page.keyboard.down("ShiftRight")
    assert abs(distance() - fast) < 1e-6
    page.keyboard.down("KeyD")
    assert abs(distance() - fast) < 1e-6
    page.keyboard.up("KeyW")
    page.keyboard.up("KeyD")
    page.keyboard.down("ArrowRight")
    assert abs(distance() - normal) < 1e-6
    page.keyboard.up("ArrowRight")
    page.keyboard.up("ShiftRight")
    page.click("#browse")


def check_journey(page):
    page.click("#catalog")
    page.fill("#search", "启林49栋")
    page.locator(".list button").first.click()
    page.click("#routeTo")
    assert page.is_visible("#journey")
    assert page.inner_text("#destination") == "启林北49栋"
    # 弹窗期间应暂停，关闭后继续走；剩余距离应与剩余折线一致。
    page.click("#help")
    remaining = page.evaluate("remainingMeters")
    assert page.evaluate("""()=>{
      let x=player.x,y=player.y,d=0;
      for(let i=route.length-1;i>=0;i--){
        const [u,v]=route[i];d+=Math.hypot(u-x,v-y);x=u;y=v;
      }
      move(.04);
      return Math.abs(d-remainingMeters)<1e-6;
    }""")
    page.click("#close")
    page.wait_for_function("d=>remainingMeters<d", arg=remaining)
    page.click("#stop")
    assert page.evaluate("walking&&!target&&!route.length&&$('journey').hidden")
    # 从非整数坐标出发，推进到终点，避免测试依赖真实的步行时长。
    assert page.evaluate("""()=>{
      const [name,,,x,y]=sites.find(s=>s[0]==='红满堂');
      startJourney(x,y,name);
      for(let i=0;route.length&&i<10000;i++)move(.037);
      return player.x===x&&player.y===y&&!target&&$('journey').hidden&&
        $('notice').textContent==='已到达红满堂';
    }""")
    page.evaluate("startJourney(spawnPoint.x,spawnPoint.y)")
    page.keyboard.press("ArrowDown")
    assert page.evaluate("!target&&!route.length&&$('journey').hidden")
    page.click("#browse")


def check_measurement(page):
    page.click("#center")
    page.click("#measure")
    page.mouse.click(400, 398)
    page.mouse.click(959, 398)
    page.click("#minus")
    assert page.evaluate("marks.length===2&&Math.abs(marks[1][0]-marks[0][0]-100)<.1")
    page.keyboard.press("Escape")
    assert page.evaluate("!measuring&&!marks.length")
    page.click("#all")
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("sw===390&&zoom===minZoom")
    page.click("#center")


def check_controls(page):
    # 不只测控件中心是否可点击，长地名、短屏横置时也要检查边缘是否被遮挡。
    for w, h in [(280, 320), (320, 480), (375, 475), (390, 844), (480, 320), (568, 320),
                 (667, 375), (821, 565), (844, 390), (1440, 900)]:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_function("sw===innerWidth&&sh===innerHeight")
        page.evaluate("""()=>{
          mode(true,false);
          const [name,,,x,y]=sites.reduce((a,b)=>a[0].length>b[0].length?a:b);
          startJourney(x,y,name);
        }""")
        for action in ["#browse", "#walk"]:
            overlaps = page.evaluate("""()=>{
              const els=[...document.querySelectorAll(
                'header,.top,.zoom,#mini,#dock,#joystick,#scale,#credit,#journey'
              )].filter(e=>e.offsetWidth);
              const errors=[];
              for(const [i,a] of els.entries()){
                const r=a.getBoundingClientRect();
                if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)
                  errors.push(a.id||a.tagName);
                for(const b of els.slice(i+1)){
                  const s=b.getBoundingClientRect();
                  if(r.left<s.right&&r.top<s.bottom&&r.right>s.left&&r.bottom>s.top)
                    errors.push([a.id||a.className,b.id||b.className]);
                }
              }
              return errors;
            }""")
            assert not overlaps, (w, h, action, overlaps)
            page.tap(action)
            assert not page.is_visible("#journey")
        page.tap("#browse")


def run(offline):
    entry = ROOT / ("像素华农.html" if offline else "index.html")
    with sync_playwright() as p:
        # 可指定已有的 Chromium 路径，默认使用 Playwright 配套浏览器。
        exe = os.getenv("CHROMIUM_PATH")
        if not exe and os.name == "nt" and not Path(p.chromium.executable_path).exists():
            # Windows 电脑上可能已安装另一版本的 Playwright 无头浏览器。
            cache = Path(os.environ["LOCALAPPDATA"]) / "ms-playwright"
            shells = sorted(cache.glob("chromium_headless_shell-*/**/chrome-headless-shell.exe"))
            if shells:
                exe = str(shells[-1])
        browser = p.chromium.launch(executable_path=exe)
        page = browser.new_page(viewport={"width": 1440, "height": 900}, has_touch=True)
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(entry.as_uri())
        page.wait_for_selector("#loading", state="hidden")
        if offline:
            assert not page.locator('script[src],link[rel="stylesheet"]').count()
        check_paths(page)
        check_catalog(page)
        check_sprint(page)
        check_journey(page)
        check_measurement(page)
        check_controls(page)
        assert not errors, errors
        browser.close()
        print(f"{entry.name} 搜索、步行、量距、横竖屏控件检查通过")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true")
    run(parser.parse_args().offline)
