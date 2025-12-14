// Simple Pro To-Do - script.js (single file, no external libs)
// Elements
const nameInput = document.getElementById('nameInput');
const saveNameBtn = document.getElementById('saveName');
const userNameEl = document.getElementById('user-name');
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const priorityInput = document.getElementById('priorityInput');
const taskList = document.getElementById('taskList');
const totalCount = document.getElementById('totalCount');
const doneCount = document.getElementById('doneCount');
const tabs = document.querySelectorAll('.tab');
const sortBy = document.getElementById('sortBy');
const clearCompletedBtn = document.getElementById('clearCompleted');
const exportBtn = document.getElementById('exportTasks');
const darkToggle = document.getElementById('darkToggle');
const themeColor = document.getElementById('themeColor');

// App state
let tasks = [];
let filter = 'all';

// Utilities
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);

function saveState(){
  localStorage.setItem('protodo_v1', JSON.stringify({tasks, name: userNameEl.textContent, accent: themeColor.value, dark: document.documentElement.classList.contains('dark')}));
}

function loadState(){
  const raw = localStorage.getItem('protodo_v1');
  if(!raw) return;
  try{
    const data = JSON.parse(raw);
    tasks = data.tasks || [];
    if(data.name) userNameEl.textContent = data.name;
    if(data.accent) themeColor.value = data.accent;
    if(data.dark) document.documentElement.classList.add('dark');
    applyAccent();
  }catch(e){ console.warn('Could not parse state', e) }
}

function updateStats(){
  totalCount.textContent = tasks.length;
  doneCount.textContent = tasks.filter(t=>t.completed).length;
}

function applyAccent(){
  document.documentElement.style.setProperty('--accent', themeColor.value);
  // update all buttons
  document.querySelectorAll('button').forEach(b=>{
    if(!b.classList.contains('delete')) b.style.background = '';
  });
}

// Render
function render(){
  // sort
  let sorted = [...tasks];
  const sortVal = sortBy.value;
  if(sortVal === 'priority'){
    const rank = {high:1, medium:2, low:3};
    sorted.sort((a,b)=>rank[a.priority]-rank[b.priority]);
  } else if(sortVal === 'date'){
    sorted.sort((a,b)=>{
      if(!a.date) return 1;
      if(!b.date) return -1;
      return new Date(a.date) - new Date(b.date);
    });
  } else {
    sorted.sort((a,b)=>b.added - a.added);
  }

  // filter
  const visible = sorted.filter(t=>{
    if(filter === 'all') return true;
    if(filter === 'active') return !t.completed;
    if(filter === 'completed') return t.completed;
  });

  taskList.innerHTML = '';
  visible.forEach(createTaskNode);
  updateStats();
  saveState();
}

// Create DOM node for task
function createTaskNode(task){
  const li = document.createElement('li');
  li.className = 'task' + (task.completed ? ' completed' : '');
  li.draggable = true;
  li.dataset.id = task.id;

  // drag events
  li.addEventListener('dragstart', e=>{
    li.classList.add('dragging');
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
  });
  li.addEventListener('dragend', ()=> li.classList.remove('dragging'));

  // checkbox / complete
  const check = document.createElement('button');
  check.className = 'check';
  check.setAttribute('aria-label', 'Toggle complete');
  check.innerHTML = task.completed ? '✓' : '';
  check.addEventListener('click', (e)=>{
    e.stopPropagation();
    task.completed = !task.completed;
    render();
  });

  // meta
  const meta = document.createElement('div');
  meta.className = 'meta';
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = task.title;

  const sub = document.createElement('div');
  sub.className = 'sub';
  let parts = [];
  if(task.date) parts.push('Due: ' + new Date(task.date).toLocaleDateString());
  if(task.priority) parts.push('Priority: ' + task.priority);
  sub.textContent = parts.join(' • ');

  meta.appendChild(title);
  meta.appendChild(sub);

  // actions
  const actions = document.createElement('div');
  actions.className = 'task-actions';
  // edit
  const editBtn = document.createElement('button');
  editBtn.className = 'icon-btn edit';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', (e)=>{
    e.stopPropagation();
    openEditModal(task);
  });
  // delete
  const delBtn = document.createElement('button');
  delBtn.className = 'icon-btn delete';
  delBtn.textContent = 'Delete';
  delBtn.addEventListener('click', (e)=>{
    e.stopPropagation();
    tasks = tasks.filter(t=>t.id !== task.id);
    render();
  });

  // priority dot
  const dot = document.createElement('span');
  dot.className = 'dot ' + (task.priority || 'medium');
  dot.title = (task.priority || 'medium') + ' priority';

  // click on entire li toggles complete
  li.addEventListener('click', ()=>{
    task.completed = !task.completed;
    render();
  });

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);

  li.appendChild(check);
  li.appendChild(meta);
  li.appendChild(dot);
  li.appendChild(actions);

  taskList.appendChild(li);
}

// Add task
taskForm.addEventListener('submit', (e)=>{
  e.preventDefault();
  const title = taskInput.value.trim();
  if(!title) return;
  const t = {
    id: uid(),
    title,
    date: dateInput.value || null,
    priority: priorityInput.value || 'medium',
    completed: false,
    added: Date.now()
  };
  tasks.push(t);
  taskInput.value = '';
  dateInput.value = '';
  render();
});

// Tabs
tabs.forEach(tb=> tb.addEventListener('click', ()=>{
  tabs.forEach(t=>t.classList.remove('active'));
  tb.classList.add('active');
  filter = tb.dataset.filter;
  render();
}));

// Sorting
sortBy.addEventListener('change', render);

// Clear completed
clearCompletedBtn.addEventListener('click', ()=>{
  tasks = tasks.filter(t=>!t.completed);
  render();
});

// Export
exportBtn.addEventListener('click', ()=>{
  const data = JSON.stringify(tasks, null, 2);
  const blob = new Blob([data], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'protodo_tasks.json';
  a.click();
  URL.revokeObjectURL(url);
});

// Save name
saveNameBtn.addEventListener('click', ()=>{
  const n = nameInput.value.trim();
  if(!n) return;
  userNameEl.textContent = n;
  nameInput.value = '';
  saveState();
});

// Export / Drag & Drop reorder support on list container
taskList.addEventListener('dragover', e=>{
  e.preventDefault();
  const dragging = document.querySelector('.dragging');
  const after = getDragAfterElement(e.clientY);
  if(!dragging) return;
  if(after == null){
    taskList.appendChild(dragging);
  } else {
    taskList.insertBefore(dragging, after);
  }
});

taskList.addEventListener('drop', e=>{
  e.preventDefault();
  // rebuild tasks order from DOM
  const ids = Array.from(document.querySelectorAll('.task')).map(n=>n.dataset.id);
  const newTasks = [];
  ids.forEach(id=>{
    const t = tasks.find(x=>x.id === id);
    if(t) newTasks.push(t);
  });
  tasks = newTasks;
  render();
});

function getDragAfterElement(y){
  const draggableElements = [...document.querySelectorAll('.task:not(.dragging)')];
  return draggableElements.reduce((closest, child)=>{
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height/2;
    if(offset < 0 && offset > (closest.offset ?? Number.NEGATIVE_INFINITY)){
      return {offset, element: child};
    } else return closest;
  }, {}).element ?? null;
}

// Quick edit (in-place simple prompt)
function openEditModal(task){
  const newTitle = prompt('Edit task title', task.title);
  if(newTitle === null) return;
  task.title = newTitle.trim() || task.title;
  const newDate = prompt('Edit due date (YYYY-MM-DD)', task.date || '');
  if(newDate !== null) task.date = newDate || null;
  const newPriority = prompt('Priority (low, medium, high)', task.priority);
  if(newPriority !== null && ['low','medium','high'].includes(newPriority)) task.priority = newPriority;
  render();
}

// Theme & dark
darkToggle.addEventListener('change', ()=>{
  document.documentElement.classList.toggle('dark', darkToggle.checked);
  saveState();
});
themeColor.addEventListener('input', ()=>{
  applyAccent();
  saveState();
});

// load & init
loadState();
applyAccent();
render();

// keyboard shortcut: Enter on name input saves name
nameInput.addEventListener('keydown', e=>{ if(e.key === 'Enter') saveNameBtn.click(); });
// Enter on task input adds if form focused
taskInput.addEventListener('keydown', e=>{ if(e.key === 'Enter') document.getElementById('addTask').click(); });
