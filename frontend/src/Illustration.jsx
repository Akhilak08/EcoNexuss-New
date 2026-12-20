import React from 'react';
function Tree({x,y,s=1}) {
  return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
    <ellipse cx="3" cy="2" rx="13" ry="5" fill="#244e35" opacity=".24"/>
    <path d="M0 0V-26" stroke="#684e36" strokeWidth="4" strokeLinecap="round"/>
    <path d="M0 -49C-15 -42 -16 -26 -10 -19C-5 -12 7 -12 13 -22C19 -32 10 -44 0 -49Z" fill="#3e9562"/>
    <path d="M0 -49C-9 -43 -13 -34 -11 -27C-8 -24 -4 -22 0 -22Z" fill="#77b97a"/>
  </g>;
}
function House({x,y,s=1,roof='#34795c',solar=false}) {
  return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
    <path d="M0 0L42 20 82 0 40 -20Z" fill="#315c43" opacity=".22" transform="translate(4 6)"/>
    <path d="M0 -35L42 -15 42 20 0 0Z" fill="#e6d6a5"/>
    <path d="M42 -15L82 -35 82 0 42 20Z" fill="#b9c491"/>
    <path d="M-4 -35L36 -55 79 -35 40 -15Z" fill={roof}/>
    <path d="M-4 -35L40 -15 42 -20 1 -39Z" fill="#22563f"/>
    <path d="M9 -23L17 -19 17 -10 9 -14ZM24 -16L32 -12 32 -3 24 -7Z" fill="#46725b"/>
    <path d="M53 -12L62 -17 62 -8 53 -3ZM68 -20L75 -24 75 -15 68 -11Z" fill="#55795d"/>
    <path d="M55 5L64 0 64 -10 55 -5Z" fill="#746c46"/>
    <path d="M5 -28l30 15m-30 3l30 15" stroke="#f6e5b8" opacity=".5" strokeWidth="1.5"/>
    {solar&&<g><path d="M13 -35l24-12 25 12-24 12z" fill="#32646a" stroke="#a0c2ac" strokeWidth="1.5"/>
      <path d="M21 -39l25 12m-17 -16l25 12m-37 -2l24-12m-16 16l24-12" stroke="#80aaa0" strokeWidth="1"/></g>}
  </g>;
}
function Lamp({x,y}) {
  return <g transform={'translate('+x+' '+y+')'}><path d="M0 0v-22l6-3" fill="none" stroke="#55715b" strokeWidth="2" strokeLinecap="round"/>
    <ellipse cx="7" cy="-25" rx="4" ry="2" fill="#f7e9ae"/><ellipse cy="1" rx="4" ry="1.5" fill="#789368"/></g>;
}
export default function Illustration() {
  return <svg className="neighbourhood-art" viewBox="0 0 520 255" role="img" aria-label="Illustration of a tree-lined neighbourhood">
    <defs><pattern id="grass" width="22" height="16" patternUnits="userSpaceOnUse"><path d="M4 9l3 -2m11 7l2 -2" stroke="#7cae69" strokeWidth="1.2" opacity=".55"/></pattern></defs>
    <ellipse cx="264" cy="222" rx="215" ry="22" fill="#103c2d" opacity=".45"/>
    <path d="M35 134L257 35 491 135 491 150 267 246 35 149Z" fill="#77975c"/>
    <path d="M35 134L257 35 491 135 267 231Z" fill="#a8c982"/>
    <path d="M35 134L257 35 491 135 267 231Z" fill="url(#grass)"/>
    <path d="M103 102L334 198 357 188 126 92Z" fill="#c7cfaa"/>
    <path d="M183 200L405 105 425 114 205 209Z" fill="#c7cfaa"/>
    <path d="M110 101L345 195M194 204L416 110" stroke="#e8e0bc" strokeWidth="2" strokeDasharray="9 8" fill="none"/>
    <path d="M58 132l48 -21 48 20 -48 22Z" fill="#8ebc70"/>
    <path d="M360 142l45 -20 53 23 -47 20Z" fill="#8abb70"/>
    <Tree x={227} y={70} s={.8}/><Tree x={269} y={65} s={.9}/><Tree x={303} y={79} s={.7}/>
    <House x={174} y={91} s={.85} roof="#568467" solar/><House x={245} y={95} s={.9} roof="#b27d55"/>
    <House x={317} y={112} s={.8} roof="#437b61"/>
    <Tree x={144} y={112} s={.8}/><Tree x={111} y={130} s={.85}/><Tree x={80} y={138} s={.68}/>
    <House x={142} y={143} s={.9} roof="#b98259"/><House x={216} y={151} s={1} roof="#4e8266" solar/>
    <Tree x={386} y={126} s={.88}/><Tree x={419} y={141} s={.8}/><Tree x={448} y={149} s={.68}/>
    <House x={292} y={174} s={.88} roof="#b28258"/>
    <Tree x={175} y={174} s={.86}/><Tree x={231} y={194} s={.8}/><Tree x={271} y={211} s={.88}/>
    <Tree x={368} y={172} s={.92}/><Tree x={401} y={160} s={.65}/>
    <Lamp x={119} y={155}/><Lamp x={200} y={181}/><Lamp x={345} y={194}/>
    <g fill="#e5d99c"><circle cx="62" cy="137" r="2"/><circle cx="70" cy="140" r="2"/><circle cx="83" cy="145" r="2"/><circle cx="435" cy="151" r="2"/></g>
    <path d="M61 148l12 5m17 8l15 6m24 10l11 5m238 18l13 -5m25 -11l12 -5" stroke="#668950" strokeWidth="2" opacity=".7"/>
  </svg>;
}
