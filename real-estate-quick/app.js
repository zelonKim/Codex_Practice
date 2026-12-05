const transactions = [
  {apt:'래미안 원베일리',meta:'신반포3차·경남아파트',district:'서초구',area:84.96,floor:19,type:'매매',price:38.2,date:'12.02',fav:true},
  {apt:'마포 래미안 푸르지오',meta:'아현동 · 4단지',district:'마포구',area:84.59,floor:13,type:'매매',price:17.4,date:'12.02',fav:false},
  {apt:'서울숲 리버뷰자이',meta:'행당동 · 2단지',district:'성동구',area:84.68,floor:21,type:'매매',price:19.8,date:'12.01',fav:true},
  {apt:'헬리오시티',meta:'가락동 · 3단지',district:'송파구',area:84.99,floor:11,type:'전세',price:8.2,date:'12.01',fav:false},
  {apt:'래미안 대치팰리스',meta:'대치동 · 1단지',district:'강남구',area:84.97,floor:16,type:'매매',price:31.5,date:'11.30',fav:false},
  {apt:'마포 프레스티지 자이',meta:'염리동 · 1단지',district:'마포구',area:59.97,floor:8,type:'매매',price:15.1,date:'11.29',fav:false},
  {apt:'올림픽파크 포레온',meta:'둔촌동 · 2단지',district:'강동구',area:84.98,floor:14,type:'매매',price:18.9,date:'11.29',fav:false},
  {apt:'아크로 리버파크',meta:'반포동',district:'서초구',area:84.95,floor:23,type:'전세',price:13.0,date:'11.28',fav:false},
  {apt:'은마아파트',meta:'대치동 · 11동',district:'강남구',area:76.79,floor:7,type:'매매',price:24.3,date:'11.28',fav:false},
  {apt:'한남더힐',meta:'한남동',district:'용산구',area:126.99,floor:5,type:'매매',price:48.0,date:'11.27',fav:false},
  {apt:'잠실엘스',meta:'잠실동 · 124동',district:'송파구',area:84.8,floor:20,type:'매매',price:23.1,date:'11.26',fav:false},
  {apt:'옥수 파크힐스',meta:'옥수동 · 103동',district:'성동구',area:59.91,floor:12,type:'전세',price:6.4,date:'11.25',fav:false},
  {apt:'마포 래미안 푸르지오',meta:'아현동 · 2단지',district:'마포구',area:59.96,floor:15,type:'매매',price:13.6,date:'11.24',fav:false},
  {apt:'래미안 원베일리',meta:'반포동',district:'서초구',area:59.96,floor:18,type:'매매',price:29.7,date:'11.23',fav:false}
];
const districts = [{name:'강남구',count:428,change:'+12%'},{name:'송파구',count:386,change:'+8%'},{name:'마포구',count:314,change:'+16%'},{name:'성동구',count:287,change:'+5%'},{name:'서초구',count:263,change:'+3%'}];
const body = document.querySelector('#transactionsBody');
const region = document.querySelector('#region');
const dealType = document.querySelector('#dealType');
const priceRange = document.querySelector('#priceRange');
const keyword = document.querySelector('#keyword');
let showAll = false;
let toastTimer;

function won(price){return `${price.toFixed(1)}억`}
function filteredRows(){
  const q=keyword.value.trim().toLowerCase();
  return transactions.filter(t=>{
    const regionOk=region.value==='all'||t.district===region.value;
    const typeOk=dealType.value==='all'||t.type===dealType.value;
    const priceOk=priceRange.value==='all'||(priceRange.value==='under10'?t.price<10:priceRange.value==='10to20'?t.price>=10&&t.price<20:t.price>=20);
    return regionOk&&typeOk&&priceOk&&(!q||t.apt.toLowerCase().includes(q)||t.district.includes(q));
  });
}
function renderTransactions(){
  const rows=filteredRows();
  const shown=showAll?rows:rows.slice(0,8);
  document.querySelector('#resultCount').textContent=`${rows.length}건`;
  if(!shown.length){body.innerHTML='<tr><td colspan="8" class="empty-state">조건에 맞는 거래가 없어요. 검색 조건을 바꿔 보세요.</td></tr>';return}
  body.innerHTML=shown.map(t=>`<tr><td><div class="apt-info"><span class="apt-mark">⌂</span><span class="apt-meta">${t.apt}<small>${t.meta}</small></span></div></td><td><span class="district-tag">${t.district}</span></td><td>${t.area.toFixed(2)}㎡</td><td>${t.floor}층</td><td><span class="deal-tag ${t.type==='전세'?'rent':''}">${t.type}</span></td><td class="amount">${won(t.price)} <small>${t.type==='전세'?'보증금':'매매가'}</small></td><td>${t.date}</td><td><button class="favorite ${t.fav?'saved':''}" aria-label="관심 단지 저장" data-name="${t.apt}">${t.fav?'♥':'♡'}</button></td></tr>`).join('');
}
function renderDistricts(){
  document.querySelector('#districtList').innerHTML=districts.map((d,i)=>`<div class="district-row"><span class="district-rank ${i<3?'top':''}">${String(i+1).padStart(2,'0')}</span><span class="district-name">${d.name}</span><span class="district-bar"><i style="width:${Math.round(d.count/428*100)}%"></i></span><span class="district-count">${d.count}<small>건</small></span></div>`).join('');
}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2400)}
document.querySelector('#searchButton').addEventListener('click',()=>{showAll=false;renderTransactions();document.querySelector('#transactions').scrollIntoView({behavior:'smooth',block:'start'})});
[region,dealType,priceRange].forEach(el=>el.addEventListener('change',()=>{showAll=false;renderTransactions()}));
keyword.addEventListener('input',()=>{showAll=false;renderTransactions()});
document.querySelector('#showAll').addEventListener('click',()=>{showAll=!showAll;renderTransactions();document.querySelector('#showAll').innerHTML=showAll?'접기 <span>↑</span>':'전체 거래 보기 <span>→</span>'});
document.querySelector('#transactionsBody').addEventListener('click',e=>{const button=e.target.closest('.favorite');if(!button)return;button.classList.toggle('saved');button.textContent=button.classList.contains('saved')?'♥':'♡';const n=document.querySelectorAll('.favorite.saved').length;document.querySelector('#savedCount').textContent=Math.max(2,n);toast(button.classList.contains('saved')?'관심 단지에 저장했어요.':'관심 단지에서 삭제했어요.')});
document.querySelector('#downloadCsv').addEventListener('click',()=>{const rows=filteredRows();const data=[['아파트','지역','전용면적(㎡)','층','거래유형','거래금액(억원)','거래일'],...rows.map(t=>[t.apt,t.district,t.area,t.floor,t.type,t.price,t.date])];const csv='\uFEFF'+data.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='아파트_실거래가.csv';a.click();URL.revokeObjectURL(url);toast(`${rows.length}건의 거래 내역을 내려받았어요.`)});
document.querySelector('#districtMore').addEventListener('click',()=>{region.value='all';dealType.value='all';priceRange.value='all';showAll=true;renderTransactions();document.querySelector('#transactions').scrollIntoView({behavior:'smooth'})});
document.querySelector('#chartPeriod').addEventListener('click',()=>toast('최근 6개월 시세 흐름을 보여드리고 있어요.'));
document.querySelector('#latestDate').addEventListener('click',()=>toast('2026년 12월 3일 기준 화면 예시 데이터예요.'));
renderDistricts();renderTransactions();
