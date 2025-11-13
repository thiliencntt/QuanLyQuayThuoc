
// Simple SPA + localStorage state
const stateKey = 'ql_quay_thuoc_v1';
let state = {medicines:[], suppliers:[], customers:[], invoices:[]};

function saveState(){ localStorage.setItem(stateKey, JSON.stringify(state)); }
function loadState(){ const s = localStorage.getItem(stateKey); if(s) state = JSON.parse(s); renderAll(); }

function renderAll(){
  document.getElementById('total-meds').innerText = state.medicines.length;
  const low = state.medicines.filter(m=>m.quantity<= (m.min||0)).length;
  document.getElementById('low-stock').innerText = low;
  document.getElementById('med-table').querySelector('tbody').innerHTML = state.medicines.map((m,i)=>`
    <tr>
      <td>${escapeHtml(m.name)}</td>
      <td>${escapeHtml(m.active)}</td>
      <td>${escapeHtml(m.manufacturer)}</td>
      <td>${formatCurrency(m.price)}</td>
      <td>${m.quantity}</td>
      <td>${m.expiry||''}</td>
      <td>
        <button data-i="${i}" class="edit">Sửa</button>
        <button data-i="${i}" class="del">Xóa</button>
      </td>
    </tr>`).join('');
  // lists
  document.getElementById('sup-list').innerHTML = state.suppliers.map((s,idx)=>`<li>${escapeHtml(s.name)} - ${escapeHtml(s.phone)}</li>`).join('');
  document.getElementById('cust-list').innerHTML = state.customers.map(c=>`<li>${escapeHtml(c.name)} - ${escapeHtml(c.phone)}</li>`).join('');
  // warnings & revenue placeholder
  document.getElementById('warnings').innerHTML = low? `<strong>Cảnh báo: ${low} thuốc tồn kho thấp</strong>` : '<small>Không có cảnh báo</small>';
  document.getElementById('revenue').innerText = state.invoices.reduce((s,inv)=>s+(inv.total||0),0) + ' VND';
}

// helpers
function formatCurrency(n){ return (n||0) + ' VND'; }
function escapeHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;'); }

// nav
document.querySelectorAll('.topnav button[data-view]').forEach(b=>{
  b.addEventListener('click',()=>{
    document.querySelectorAll('.topnav button').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const view = b.dataset.view;
    document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
    document.getElementById(view).classList.add('active');
  });
});

// modal helpers
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');
const modalTitle = document.getElementById('modal-title');
document.getElementById('modal-cancel').addEventListener('click', ()=> modal.classList.add('hidden'));

function openForm(title, html, onSave){
  modalTitle.innerText = title;
  modalBody.innerHTML = html;
  modal.classList.remove('hidden');
  document.getElementById('modal-save').onclick = ()=>{ onSave(); modal.classList.add('hidden'); };
}

// add sample
document.getElementById('btn-sample').addEventListener('click', ()=>{
  addSampleData(); saveState(); renderAll();
});
function addSampleData(){
  if(state.medicines.length) return;
  state.suppliers.push({name:'Công ty Dược A', phone:'0987654321'});
  state.customers.push({name:'Nguyễn Văn A', phone:'0987654321'});
  state.medicines.push({name:'Panadol', active:'Paracetamol', manufacturer:'GSK', price:12000, quantity:10, expiry:'2025-12-31'});
  state.medicines.push({name:'Amoxicillin', active:'Amoxicillin', manufacturer:'ABC Pharma', price:15000, quantity:2, expiry:'2024-08-01', min:5});
  state.invoices.push({date:new Date().toISOString(), total:12000});
}

// add med button
document.getElementById('add-med').addEventListener('click', ()=>{
  openForm('Thêm thuốc', `
    <label>Tên</label><input id="f-name" />
    <label>Hoạt chất</label><input id="f-active" />
    <label>Nhà sản xuất</label><input id="f-man" />
    <label>Giá</label><input id="f-price" type="number" />
    <label>Số lượng</label><input id="f-qty" type="number" />
    <label>Hạn dùng</label><input id="f-exp" type="date" />
  `, ()=>{
    const m = {name:document.getElementById('f-name').value, active:document.getElementById('f-active').value, manufacturer:document.getElementById('f-man').value, price: Number(document.getElementById('f-price').value||0), quantity: Number(document.getElementById('f-qty').value||0), expiry:document.getElementById('f-exp').value};
    state.medicines.push(m); saveState(); renderAll();
  });
});

// edit & delete meds (delegate)
document.querySelector('#med-table tbody').addEventListener('click', (e)=>{
  const btn = e.target;
  if(btn.classList.contains('edit')){
    const i = Number(btn.dataset.i);
    const med = state.medicines[i];
    openForm('Sửa thuốc', `
      <label>Tên</label><input id="f-name" value="${escapeHtml(med.name)}" />
      <label>Hoạt chất</label><input id="f-active" value="${escapeHtml(med.active)}" />
      <label>Nhà sản xuất</label><input id="f-man" value="${escapeHtml(med.manufacturer)}" />
      <label>Giá</label><input id="f-price" type="number" value="${med.price}" />
      <label>Số lượng</label><input id="f-qty" type="number" value="${med.quantity}" />
      <label>Hạn dùng</label><input id="f-exp" type="date" value="${med.expiry||''}" />
    `, ()=>{
      med.name = document.getElementById('f-name').value;
      med.active = document.getElementById('f-active').value;
      med.manufacturer = document.getElementById('f-man').value;
      med.price = Number(document.getElementById('f-price').value||0);
      med.quantity = Number(document.getElementById('f-qty').value||0);
      med.expiry = document.getElementById('f-exp').value;
      saveState(); renderAll();
    });
  } else if(btn.classList.contains('del')){
    const i = Number(btn.dataset.i);
    if(confirm('Xóa thuốc này?')){ state.medicines.splice(i,1); saveState(); renderAll(); }
  }
});

// search
document.getElementById('search-med').addEventListener('input', (e)=>{
  const q = e.target.value.toLowerCase();
  document.querySelectorAll('#med-table tbody tr').forEach(tr=>{
    const txt = tr.innerText.toLowerCase();
    tr.style.display = txt.includes(q)?'':'none';
  });
});

// export CSV utilities
function exportCSV(filename, rows){
  const csv = rows.map(r=> r.map(c=>`"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename + '.csv';
  link.click();
}
document.getElementById('export-csv').addEventListener('click', ()=>{
  const rows = [['Tên','Hoạt chất','Nhà sản xuất','Giá','Số lượng','Hạn dùng']].concat(state.medicines.map(m=>[m.name,m.active,m.manufacturer,m.price,m.quantity,m.expiry]));
  exportCSV('medicines', rows);
});
document.getElementById('export-monthly').addEventListener('click', ()=>{
  const byMonth = {};
  state.invoices.forEach(inv=>{ const d = new Date(inv.date); const key = `${d.getFullYear()}-${('0'+(d.getMonth()+1)).slice(-2)}`; byMonth[key] = (byMonth[key]||0) + (inv.total||0); });
  const rows = [['month','revenue']].concat(Object.keys(byMonth).map(k=>[k,byMonth[k]]));
  exportCSV('report_monthly', rows);
});

// initial load
loadState();
renderAll();
