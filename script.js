const STORAGE_KEY = 'todoByDate';
let todoFiles = {};
let currentDate = getTodayDate();
let editingIndex = null;

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function saveTodoFiles() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todoFiles));
}

function loadTodoFiles() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return {};
  try {
    const parsed = JSON.parse(saved);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.error('Failed to load todo files:', error);
    return {};
  }
}

function ensureCurrentDate() {
  const today = getTodayDate();
  // Don't auto-create today's list — allow choosing any date without
  // forcing today's todos to appear. If no files exist, currentDate stays today.
  if (!Object.keys(todoFiles).length) {
    // leave todoFiles empty; user will create lists by adding todos
    currentDate = today;
    return;
  }
  if (!todoFiles[currentDate]) {
    currentDate = todoFiles[today] ? today : Object.keys(todoFiles)[0];
  }
}

function formatDateFromOffset(offset) {
  const d = new Date(currentDate);
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function changeDateBy(offset) {
  const target = formatDateFromOffset(offset);
  // Smoothly update UI
  smoothChange(() => setCurrentDate(target));
}

function smoothChange(updateFn) {
  const heading = document.getElementById('date-heading');
  const todoList = document.getElementById('todo-list');
  if (heading) heading.style.opacity = '0';
  if (todoList) todoList.style.opacity = '0';
  // small delay to allow fade out
  setTimeout(() => {
    updateFn();
    if (heading) heading.style.opacity = '1';
    if (todoList) todoList.style.opacity = '1';
  }, 180);
}

function addTodo(todo) {
  if (!todoFiles[currentDate]) {
    todoFiles[currentDate] = [];
  }
  todoFiles[currentDate].push(todo);
}

function removeTodo(index) {
  todoFiles[currentDate].splice(index, 1);
}

function startEditTodo(index) {
  editingIndex = index;
  const input = document.getElementById('todo-input');
  const addBtn = document.getElementById('add-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  if (!input || !addBtn) return;
  input.value = todoFiles[currentDate][index] || '';
  addBtn.textContent = 'Save';
  cancelBtn?.classList.remove('hidden');
  input.focus();
  // update the list UI to show selected item
  renderTodos();
}

function stopEditMode() {
  editingIndex = null;
  const input = document.getElementById('todo-input');
  const addBtn = document.getElementById('add-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  if (input) input.value = '';
  if (!addBtn) return;
  addBtn.textContent = 'Add';
  cancelBtn?.classList.add('hidden');
  renderTodos();
}

function updateTodo(value) {
  if (editingIndex === null) return;
  todoFiles[currentDate][editingIndex] = value;
}

function setCurrentDate(date) {
  stopEditMode();
  const selectedDate = date || getTodayDate();
  if (!todoFiles[selectedDate]) {
    // create empty list for selected date only when user navigates to it
    todoFiles[selectedDate] = [];
  }
  currentDate = selectedDate;
  renderDatePicker();
  renderTodos();
  saveTodoFiles();
}

function renderDatePicker() {
  const dateInput = document.getElementById('date-picker');
  if (!dateInput) return;
  dateInput.value = currentDate;
}

function renderTodos() {
  const todoList = document.getElementById('todo-list');
  const heading = document.getElementById('date-heading');
  if (!todoList) return;

  todoList.innerHTML = '';
  const todos = todoFiles[currentDate] || [];

  if (heading) {
    heading.textContent = currentDate;
  }

  if (!todos.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'No todos for this date yet. Add one above.';
    todoList.appendChild(empty);
    return;
  }

  todos.forEach((todo, index) => {
    const li = document.createElement('li');

    const text = document.createElement('span');
    text.textContent = todo;
    text.className = 'todo-text';
    // clicking the text should open the item for full view/edit
    text.addEventListener('click', () => startEditTodo(index));

    const controls = document.createElement('div');
    controls.className = 'item-controls';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeTodo(index);
      saveTodoFiles();
      renderTodos();
      stopEditMode();
    });

    controls.appendChild(removeBtn);
    li.appendChild(text);
    li.appendChild(controls);

    // clicking anywhere on the list item (except the remove button) opens it
    li.addEventListener('click', () => startEditTodo(index));

    // visually indicate the selected/edited item
    if (index === editingIndex) li.classList.add('selected');
    else li.classList.remove('selected');
    todoList.appendChild(li);
  });
}

function setupTodoUI() {
  const dateInput = document.getElementById('date-picker');
  const todayBtn = document.getElementById('today-btn');
  const prevBtn = document.getElementById('prev-day');
  const nextBtn = document.getElementById('next-day');
  const input = document.getElementById('todo-input');
  const addBtn = document.getElementById('add-btn');
  const cancelBtn = document.getElementById('cancel-btn');

  if (!dateInput || !todayBtn || !input || !addBtn || !cancelBtn) return;

  dateInput.addEventListener('change', event => {
    // smooth transition when choosing a date
    smoothChange(() => setCurrentDate(event.target.value));
  });

  todayBtn.addEventListener('click', () => {
    smoothChange(() => setCurrentDate(getTodayDate()));
  });

  prevBtn.addEventListener('click', () => changeDateBy(-1));
  nextBtn.addEventListener('click', () => changeDateBy(1));

  cancelBtn.addEventListener('click', () => {
    stopEditMode();
    input.value = '';
  });

  const addTask = () => {
    const value = input.value.trim();
    if (!value) return;
    if (editingIndex === null) {
      addTodo(value);
    } else {
      updateTodo(value);
      stopEditMode();
    }
    saveTodoFiles();
    renderTodos();
    input.value = '';
    input.focus();
  };

  addBtn.addEventListener('click', addTask);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.ctrlKey) {
      event.preventDefault();
      addTask();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  todoFiles = loadTodoFiles();
  ensureCurrentDate();
  renderDatePicker();
  renderTodos();
  setupTodoUI();
});
// testing git