const fs=require('fs')
let html=fs.readFileSync('template.html','utf8')
html=html.replace('</style>',`
#renderToggle[aria-expanded=true]{border-color:#74f1d4;color:#74f1d4}
#renderPanel{position:fixed;z-index:5;right:4%;top:calc(5% + 56px);background:#051e30f2;border:1px solid #acd8ee42;backdrop-filter:blur(20px);width:246px;padding:16px 18px;border-radius:18px;box-shadow:0 12px 36px #00122166}
#renderPanel label,#renderPanel div{display:flex;align-items:center;justify-content:space-between;min-height:40px}
#renderPanel label{cursor:pointer}#renderPanel input{margin:0;width:18px;height:18px;accent-color:#74f1d4;cursor:pointer}
#renderPanel div{min-height:29px;padding-bottom:10px;border-bottom:1px solid #acd8ee33}
#renderPanel button{height:auto;padding:4px 6px;background:none;color:#74f1d4;border:0;font-size:12px}
#renderPanel output{display:block;border-top:1px solid #acd8ee33;padding-top:12px;margin-top:6px;font:12px monospace;color:#96e9e1}
@media(max-width:760px){#renderToggle span{display:none}#renderToggle{padding:0 10px}#renderPanel{max-height:55vh;overflow:auto}}
@media(max-width:420px){header small{font-size:10px}.controls button{height:40px}#feed svg{display:none}}
</style>`)
html=html.replace('<button id="reset"',`<button id="renderToggle" aria-expanded="false" aria-controls="renderPanel" title="렌더링 옵션" aria-label="렌더링 옵션"><svg viewBox="0 0 24 24"><path d="M12 2 22 7.5 22 17 12 22 2 17 2 7.5Z M2 7.5 12 13 22 7.5 M12 13V22 M12 2V13 M2 17 12 13 22 17"/></svg><span>렌더링</span></button><button id="reset"`)
html=html.replace('<div id="hint">',`<aside id="renderPanel" hidden aria-label="렌더링 설정">
<div><strong>렌더링 옵션</strong><button id="renderDefault">기본값 복원</button></div>
<label>와이어프레임<input type="checkbox" id="wire"></label>
<label>표면 텍스처<input type="checkbox" id="textures" checked></label>
<label>그림자<input type="checkbox" id="shadows" checked></label>
<label>수중 빛무늬<input type="checkbox" id="caustics" checked></label>
<label>법선 색상 보기<input type="checkbox" id="normals"></label>
<output id="metrics">3D · WebGL</output></aside>
<div id="hint">`)
fs.writeFileSync('template.html',html)
