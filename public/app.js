async function api(path, opts={}){
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error((await res.text()) || res.status);
  if (res.status === 204) return null;
  return res.json();
}

const tableBody = document.querySelector('#recordsTable tbody');
const createForm = document.getElementById('createForm');
const editForm = document.getElementById('editForm');
const bulkForm = document.getElementById('bulkForm');

async function load(){
  try{
    const recs = await api('/records');
    tableBody.innerHTML = '';
    recs.forEach(r=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${r._id || r.id}</td><td>${r.name}</td><td>${r.dept}</td><td>${r.age}</td><td>${r.year || ''}</td><td>
        <button class="edit" data-id="${r._id || r.id}">Edit</button>
        <button class="del" data-id="${r._id || r.id}">Delete</button>
      </td>`;
      tableBody.appendChild(tr);
    });
  }catch(e){alert('Failed to load records: '+e.message)}
}

createForm.addEventListener('submit', async e=>{
  e.preventDefault();
  const fd = new FormData(createForm);
  const payload = { name: fd.get('name'), dept: fd.get('dept'), age: Number(fd.get('age')), year: Number(fd.get('year')) };
  try{ await api('/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); createForm.reset(); load(); }
  catch(e){alert('Create failed: '+e.message)}
});

// delegation for edit/delete
tableBody.addEventListener('click', e=>{
  const btn = e.target.closest('button'); if(!btn) return;
  const id = btn.dataset.id;
  if (btn.classList.contains('del')){
    if (!confirm('Delete record '+id+'?')) return;
    api('/records/'+id,{method:'DELETE'}).then(()=>load()).catch(err=>alert('Delete failed: '+err.message));
  } else if (btn.classList.contains('edit')){
    // populate edit form
    const row = btn.closest('tr');
    const cells = row.querySelectorAll('td');
    editForm.id.value = id;
    editForm.name.value = cells[1].textContent;
    editForm.dept.value = cells[2].textContent;
    editForm.age.value = cells[3].textContent;
    editForm.year.value = cells[4].textContent;
  }
});

document.getElementById('putBtn').addEventListener('click', async ()=>{
  const id = editForm.id.value; if(!id) return alert('Select a record first');
  const payload = { name: editForm.name.value || undefined, dept: editForm.dept.value || undefined, age: editForm.age.value ? Number(editForm.age.value) : undefined, year: editForm.year.value ? Number(editForm.year.value) : undefined };
  try{ await api('/records/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); editForm.reset(); load(); }
  catch(e){alert('Update failed: '+e.message)}
});

document.getElementById('patchBtn').addEventListener('click', async ()=>{
  const id = editForm.id.value; if(!id) return alert('Select a record first');
  const payload = {};
  if (editForm.name.value) payload.name = editForm.name.value;
  if (editForm.dept.value) payload.dept = editForm.dept.value;
  if (editForm.year.value) payload.year = Number(editForm.year.value);
  try{ await api('/records/'+id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); editForm.reset(); load(); }
  catch(e){alert('Patch failed: '+e.message)}
});

bulkForm.addEventListener('submit', async e=>{
  e.preventDefault();
  const fd = new FormData(bulkForm);
  const payload = {};
  if (fd.get('name')) payload.name = fd.get('name');
  if (fd.get('dept')) payload.dept = fd.get('dept');
  if (fd.get('year')) payload.year = Number(fd.get('year'));
  try{ await api('/records',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); bulkForm.reset(); load(); }
  catch(e){alert('Bulk update failed: '+e.message)}
});

// initial load
load();
