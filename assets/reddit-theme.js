(function () {
  "use strict";
  var KEY = "52shuku-arsip-reddit-theme";
  var html = document.documentElement;
  var current = document.currentScript;
  var base = current ? new URL("../", current.src) : new URL("./", location.href);
  var theme = "light";
  var generated = document.createElement("style");
  generated.id = "reddit-generated-theme";
  var manual = null;
  var queued = false;
  var adopted=null, manualAdopted=null;

  function read() {
    try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; }
    catch (e) { return theme; }
  }
  function svg(paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  var moon = svg('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>');
  var sun = svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');

  function apply(value) {
    theme = value === "dark" ? "dark" : "light";
    html.setAttribute("data-rd-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = theme === "dark" ? "#1A1A1B" : "#FFFFFF";
    var btn = document.getElementById("rd-toggle");
    if (btn) {
      var label = theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap";
      btn.innerHTML = theme === "dark" ? sun : moon;
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.setAttribute("aria-pressed", String(theme === "dark"));
    }
  }
  apply(read());
  document.head.appendChild(generated);

  function splitSelectors(s) {
    var out = [], depth = 0, start = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === "(" || c === "[") depth++;
      if (c === ")" || c === "]") depth--;
      if (c === "," && depth === 0) { out.push(s.slice(start, i).trim()); start = i + 1; }
    }
    out.push(s.slice(start).trim());
    return out;
  }
  function scope(s) {
    return splitSelectors(s).map(function (x) {
      if (/^html\b/.test(x)) return "html[data-rd-theme]" + x.slice(4);
      if (/^:root\b/.test(x)) return "html[data-rd-theme]" + x.slice(5);
      return "html[data-rd-theme] " + x;
    }).join(",");
  }
  var COVER = /\.(?:bk|fv)-(?:cover|spine|shine|ct|ca|cg|ribbon)(?:\b|$)/;
  var MUTED = ["3b5452","5b7371","5b6b73","66757c","8a979c","7a8a90","4b5a63"];
  function parseColor(v) {
    if (!v) return null;
    v = v.trim().toLowerCase();
    if (v === "white") return [255,255,255,1];
    if (v === "black") return [0,0,0,1];
    var m = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/);
    if (m) return [+m[1],+m[2],+m[3],m[4] === undefined ? 1 : +m[4]];
    m = v.match(/^#([0-9a-f]{3,8})$/);
    if (m) {
      var h = m[1];
      if (h.length === 3 || h.length === 4) h = h.split("").map(function(c){return c+c;}).join("");
      return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8 ? parseInt(h.slice(6,8),16)/255 : 1];
    }
    return null;
  }
  function light(c) { return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255; }
  function hex(c) { return c.slice(0,3).map(function(n){return ("0"+Math.round(n).toString(16)).slice(-2);}).join(""); }
  function V(n) { return "var(--rd-" + n + ")"; }

  function convert(rule) {
    var sel = rule.selectorText;
    if (!sel || COVER.test(sel)) return "";
    var st = rule.style, d = [];
    function add(p,v) { d.push(p + ":" + v + " !important"); }
    var custom = /\.(?:dp|bk|fv|sm)-/.test(sel);
    var active = /\.(?:cur|on|active)(?:\b|$)|\[aria-(?:pressed|selected)=["']?true/.test(sel);
    var bg = st.getPropertyValue("background-color");
    var bi = st.getPropertyValue("background-image");
    var color = st.getPropertyValue("color");

    if (!custom) {
      if (sel.indexOf("data-grok-adapt") !== -1) {
        var adapt = st;
        if (adapt.backgroundColor && adapt.backgroundColor !== "rgba(0, 0, 0, 0)" && /data-grok-adapt-bg/.test(sel))
          add("background-color", V(sel.indexOf("subtle") !== -1 ? "subtle" : "card"));
        if (/data-grok-adapt-ink/.test(sel)) add("color", V(sel.indexOf("primary") !== -1 ? "text" : "muted"));
        if (/data-grok-adapt-border/.test(sel)) add("border-color", V("border"));
      } else if (color && parseColor(color)) {
        var rc = parseColor(color);
        add("color", V(rc[3] < .85 ? "muted" : "text"));
      }
      if (bg) {
        var bc = parseColor(bg);
        if (bc && bc[3] > 0 && sel.indexOf("data-grok-adapt") === -1) add("background-color", V("chip"));
      }
      return d.length ? scope(sel) + "{" + d.join(";") + "}" : "";
    }

    var bc2 = parseColor(bg);
    var solid = false;
    if (active) {
      add("background", V("active"));
      add("color", V("on-active"));
      solid = true;
    } else if (bi && bi !== "none") {
      if (/-(root)\b/.test(sel)) add("background", V("bg"));
      else if (/-(shelf|hero|banner|head)\b/.test(sel)) add("background", V("bg"));
      else if (/-(sect)\b/.test(sel)) add("background", V("red"));
      else add("background", V("card"));
    } else if (bc2 && bc2[3] > 0) {
      if (light(bc2) > .8) {
        if (/-(root)\b/.test(sel)) add("background-color", V("bg"));
        else if (/-(tag|clear|why)\b/.test(sel)) add("background-color", V("chip"));
        else add("background-color", V(bc2[0] >= 250 && bc2[1] >= 250 && bc2[2] >= 250 ? "card" : "subtle"));
      } else {
        add("background-color", V("chip"));
        solid = true;
      }
    } else if (bg && /var\(|color-mix/.test(bg)) {
      add("background-color", V("chip"));
    }

    if (color && !active) {
      var cc = parseColor(color);
      if (color === "inherit" || color === "currentcolor") {
        add("color", color);
      } else if (solid) {
        add("color", V("text"));
      } else if (cc) {
        add("color", V(MUTED.indexOf(hex(cc)) !== -1 || cc[3] < .8 ? "muted" : "text"));
      } else if (!/^var\(/.test(color)) {
        add("color", V("text"));
      }
    }
    if (active && /\.cur\s+small/.test(sel)) add("color", V("on-active"));

    ["top","right","bottom","left"].forEach(function(side) {
      var bs = st.getPropertyValue("border-" + side + "-style");
      var bw = st.getPropertyValue("border-" + side + "-width");
      var bc3 = st.getPropertyValue("border-" + side + "-color");
      if (bs && bs !== "none" && bs !== "hidden") {
        if (/-(tile)$/.test(sel)) {
          add("border-bottom","0");
        } else {
          add("border-" + side + "-width", "1px");
          add("border-" + side + "-style", bs === "dashed" && /-(none|empty)/.test(sel) ? "dashed" : "solid");
          add("border-" + side + "-color", V(active ? "active" : "border"));
        }
      } else if (bc3 && bc3 !== "currentcolor" && /border(?:-color|-top-color|-right-color|-bottom-color|-left-color)?:/.test(rule.cssText)) {
        add("border-" + side + "-color", V("border"));
      }
    });
    if (st.boxShadow && st.boxShadow !== "none") add("box-shadow","none");
    if (st.borderRadius && st.borderRadius !== "999px" && st.borderRadius !== "50%") {
      var radius = parseFloat(st.borderRadius);
      if (radius >= 14) add("border-radius","12px");
    }
    if (st.fontFamily && /\.(?:dp|bk|fv|sm)-/.test(sel)) add("font-family", '"IBM Plex Sans", "Noto Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif');
    if (st.textShadow && st.textShadow !== "none") add("text-shadow","none");
    return d.length ? scope(sel) + "{" + d.join(";") + "}" : "";
  }

  function rebuild() {
    queued = false;
    var out = [];
    function walk(rules) {
      for (var i=0;i<rules.length;i++) {
        var r=rules[i];
        if (r.selectorText && r.style) {
          var c=convert(r);
          if(c) out.push(c);
        } else if (r.cssRules && (r.conditionText !== undefined || r.media)) {
          var start=out.length;
          walk(r.cssRules);
          var inner=out.splice(start);
          if(inner.length) {
            var prefix=r.cssText.slice(0,r.cssText.indexOf("{"));
            out.push(prefix + "{" + inner.join("\n") + "}");
          }
        }
      }
    }
    for (var i=0;i<document.styleSheets.length;i++) {
      var sh=document.styleSheets[i], owner=sh.ownerNode;
      if(owner===generated || (owner && owner.id && owner.id.indexOf("reddit-")===0)) continue;
      try { walk(sh.cssRules); } catch(e) {}
    }
    var text=out.join("\n");
    if (window.CSSStyleSheet && "replaceSync" in CSSStyleSheet.prototype && "adoptedStyleSheets" in document) {
      if (!adopted) {
        adopted=new CSSStyleSheet();
        manualAdopted=new CSSStyleSheet();
      }
      adopted.replaceSync(text);
      if (manual && manual.sheet) {
        try {
          manualAdopted.replaceSync(Array.from(manual.sheet.cssRules).map(function(r){return r.cssText;}).join("\n"));
        } catch(e) {}
      }
      document.adoptedStyleSheets=Array.from(document.adoptedStyleSheets).filter(function(sh){return sh!==adopted && sh!==manualAdopted;}).concat([adopted,manualAdopted]);
      return;
    }
    generated.textContent=text;
    document.head.appendChild(generated);
  }
  function schedule() {
    if (!queued) {
      queued=true;
      requestAnimationFrame(rebuild);
    }
  }

  function localInput() {
    return document.querySelector('#root .dp-input, #root .bk-search, #root .fv-search, #root input[type="search"], #root input[type="text"], #root input:not([type]), #root textarea');
  }
  function setValue(input,value) {
    var proto=input.tagName==="TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto,"value").set.call(input,value);
    input.dispatchEvent(new Event("input",{bubbles:true}));
    input.dispatchEvent(new Event("change",{bubbles:true}));
  }
  function reveal(input) {
    var header=document.getElementById("rd-header");
    var hh=header ? header.getBoundingClientRect().height : 0;
    var top=input.getBoundingClientRect().top;
    if(top < hh+8 || top > window.innerHeight-100) {
      window.scrollTo({top:Math.max(0,top+window.scrollY-hh-24),behavior:"auto"});
    }
  }

  function mount() {
    var path=location.pathname;
    var rel=path.indexOf(base.pathname)===0 ? path.slice(base.pathname.length) : "";
    var isHome=!rel || rel==="index.html";
    var links=[
      ["index.html","Semua koleksi",isHome],
      ["52shuku/beranda.html","Katalog 52shuku",rel.indexOf("52shuku/")===0 && rel!=="52shuku/cari-novel-mirip.html"],
      ["baihe-link/beranda.html","Favorit Baihe Link",rel.indexOf("baihe-link/")===0],
      ["52shuku/cari-novel-mirip.html","Novel mirip",rel==="52shuku/cari-novel-mirip.html"]
    ];
    var header=document.createElement("header");
    header.id="rd-header";
    header.innerHTML=
      '<div class="rd-bar">'+
        '<a class="rd-brand" href="'+new URL("index.html",base).href+'" aria-label="52shuku Arsip — beranda">'+
          '<img src="'+new URL("favicon.svg?v=rd1",base).href+'" alt="" width="36" height="36">'+
          '<span>52shuku <b>Arsip</b></span></a>'+
        '<form class="rd-search" role="search" id="rd-form">'+
          '<input id="rd-query" type="search" placeholder="Cari" aria-label="Cari di halaman ini" autocomplete="off">'+
          '<button type="submit" aria-label="Cari" title="Cari">'+svg('<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>')+'</button>'+
        '</form>'+
        '<a class="rd-home" href="'+new URL("index.html",base).href+'" aria-label="Beranda" title="Beranda">'+svg('<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>')+'</a>'+
        '<button type="button" id="rd-toggle" aria-label="Aktifkan mode gelap"></button>'+
      '</div>'+
      '<nav class="rd-nav" aria-label="Navigasi koleksi">'+
        links.map(function(l){return '<a href="'+new URL(l[0],base).href+'"'+(l[2]?' class="active" aria-current="page"':'')+'>'+l[1]+'</a>';}).join("")+
      '</nav>';
    document.body.insertBefore(header,document.body.firstChild);
    apply(theme);

    document.getElementById("rd-toggle").addEventListener("click",function(){
      var next=theme==="dark"?"light":"dark";
      try{localStorage.setItem(KEY,next);}catch(e){}
      apply(next);
    });
    var query=document.getElementById("rd-query");
    var catalog=rel==="52shuku/beranda.html" || rel==="baihe-link/beranda.html";
    function searchElsewhere(value) {
      var target=rel.indexOf("baihe-link/")===0 ? "baihe-link/rak-01.html" :
        rel==="52shuku/beranda.html" ? "52shuku/rak-01.html" : "index.html";
      var u=new URL(target,base);
      u.searchParams.set("q",value);
      location.href=u.href;
    }
    query.addEventListener("input",function(){
      var input=localInput();
      if(input && rel!=="52shuku/cari-novel-mirip.html") setValue(input,query.value);
    });
    document.getElementById("rd-form").addEventListener("submit",function(e){
      e.preventDefault();
      var input=localInput();
      if(!input){searchElsewhere(query.value);return;}
      setValue(input,query.value);
      if(rel==="52shuku/cari-novel-mirip.html"){
        var go=document.querySelector(".sm-go");
        if(go && !go.disabled)go.click();
      }
      reveal(input);
    });
    document.addEventListener("input",function(e){
      if(e.target===localInput())query.value=e.target.value;
    });
    document.addEventListener("click",function(e){
      if(e.target.closest && e.target.closest(".dp-clear,.bk-reset,.fv-reset")) {
        setTimeout(function(){var input=localInput();if(input)query.value=input.value;},0);
      }
    });

    function updateSize(){
      html.style.setProperty("--rd-header",Math.ceil(header.getBoundingClientRect().height)+"px");
    }
    updateSize();
    if(window.ResizeObserver)new ResizeObserver(updateSize).observe(header);
    window.addEventListener("resize",updateSize);

    var link=document.getElementById("reddit-theme");
    if(link){manual=link;}
    rebuild();
    var observer=new MutationObserver(function(records){
      var changed=false;
      records.forEach(function(r){
        if(r.target===generated || r.target===header || header.contains(r.target))return;
        var t=r.target.nodeType===1?r.target:r.target.parentElement;
        if(t && t.tagName==="STYLE"){changed=true;return;}
        [r.addedNodes,r.removedNodes].forEach(function(list){
          for(var i=0;i<list.length;i++){
            var n=list[i];
            if(n===generated || n===manual || n===header)continue;
            if(n.nodeType===1 && (n.tagName==="STYLE" || n.tagName==="LINK" || n.querySelector("style")))changed=true;
          }
        });
      });
      if(changed)schedule();
    });
    observer.observe(document.documentElement,{childList:true,subtree:true});
    if(manual)manual.addEventListener("load",function(){rebuild();});

    var params=new URLSearchParams(location.search);
    if(params.has("q")){
      var tries=0;
      var timer=setInterval(function(){
        tries++;
        var input=localInput();
        if(input){
          clearInterval(timer);
          query.value=params.get("q");
          setValue(input,query.value);
          reveal(input);
        }else if(tries>50)clearInterval(timer);
      },100);
    }
  }
  window.addEventListener("storage",function(e){if(e.key===KEY || e.key===null)apply(read());});
  window.addEventListener("pageshow",function(){apply(read());});
  window.addEventListener("load",function(){if(document.getElementById("rd-header"))rebuild();});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);
  else mount();
})();
