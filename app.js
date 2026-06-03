const state = {
  view: 'month',
  currentDate: new Date(),
  events: [],
  searchTerm: '',
  filterType: 'all',
  activeEventId: null,
};

const elements = {
  monthTitle: document.getElementById('monthTitle'),
  prevMonth: document.getElementById('prevMonth'),
  nextMonth: document.getElementById('nextMonth'),
  calendarGrid: document.getElementById('calendarGrid'),
  calendarPanel: document.querySelector('.calendar-panel'),
  viewButtons: document.querySelectorAll('[data-view]'),
  addEventButton: document.getElementById('addEventButton'),
  modalBackdrop: document.getElementById('modalBackdrop'),
  eventForm: document.getElementById('eventForm'),
  eventTitle: document.getElementById('eventTitle'),
  eventDate: document.getElementById('eventDate'),
  eventTime: document.getElementById('eventTime'),
  eventEndTime: document.getElementById('eventEndTime'),
  eventType: document.getElementById('eventType'),
  eventDescription: document.getElementById('eventDescription'),
  eventReminder: document.getElementById('eventReminder'),
  eventId: document.getElementById('eventId'),
  deleteEventButton: document.getElementById('deleteEventButton'),
  searchInput: document.getElementById('searchInput'),
  filterSelect: document.getElementById('filterSelect'),
  agendaList: document.getElementById('agendaList'),
  eventCount: document.getElementById('eventCount'),
  filterStatus: document.getElementById('filterStatus'),
  importButton: document.getElementById('importButton'),
  exportButton: document.getElementById('exportButton'),
};

const eventColors = {
  personal: '#6366f1',
  work: '#0ea5e9',
  reminder: '#f97316',
  goal: '#22c55e',
};

function loadEvents() {
  const raw = localStorage.getItem('smartCalendarEvents');
  state.events = raw ? JSON.parse(raw) : [];
}

function saveEvents() {
  localStorage.setItem('smartCalendarEvents', JSON.stringify(state.events));
}

function formatMonthTitle(date) {
  return date.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long' });
}

function getDaysForMonth(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const days = [];
  const startWeekday = firstDay.getDay();
  const totalSlots = Math.max(35, startWeekday + lastDay.getDate());

  for (let slot = 0; slot < totalSlots; slot += 1) {
    const dayNumber = slot - startWeekday + 1;
    const dateObj = new Date(year, month, dayNumber);
    days.push({
      date: dateObj,
      active: dayNumber >= 1 && dayNumber <= lastDay.getDate(),
    });
  }

  return days;
}

function filterEvents(events) {
  return events.filter((event) => {
    const matchesKeyword = state.searchTerm === '' || [event.title, event.description, event.type].some((field) => field.toLowerCase().includes(state.searchTerm.toLowerCase()));
    const matchesType = state.filterType === 'all' || event.type === state.filterType;
    return matchesKeyword && matchesType;
  });
}

function renderCalendar() {
  elements.monthTitle.textContent = formatMonthTitle(state.currentDate);
  elements.calendarGrid.innerHTML = '';

  const days = getDaysForMonth(state.currentDate);
  const filteredEvents = filterEvents(state.events);

  ['日','一','二','三','四','五','六'].forEach((label) => {
    const cell = document.createElement('div');
    cell.className = 'day-label';
    cell.textContent = label;
    elements.calendarGrid.appendChild(cell);
  });

  days.forEach(({ date, active }) => {
    const cell = document.createElement('div');
    const isToday = new Date().toDateString() === date.toDateString();
    cell.className = `day-cell${active ? '' : ' other-month'}${isToday ? ' today' : ''}`;
    cell.dataset.date = date.toISOString();

    const dateCircle = document.createElement('div');
    dateCircle.className = 'date-circle';
    dateCircle.textContent = date.getDate();
    cell.appendChild(dateCircle);

    const dayEvents = filteredEvents
      .filter((event) => new Date(event.date).toDateString() === date.toDateString())
      .sort((a, b) => a.time.localeCompare(b.time));

    dayEvents.slice(0, 3).forEach((event) => {
      const pill = document.createElement('span');
      pill.className = `event-pill type-${event.type}`;
      pill.style.background = eventColors[event.type] || eventColors.personal;
      pill.textContent = `${event.time || '全天'} ${event.title}`;
      pill.title = event.description || '';
      pill.addEventListener('click', (eventClick) => {
        eventClick.stopPropagation();
        openModal(event.id);
      });
      cell.appendChild(pill);
    });

    if (dayEvents.length > 3) {
      const more = document.createElement('span');
      more.className = 'filter-tag';
      more.textContent = `還有 ${dayEvents.length - 3} 個行程`; 
      cell.appendChild(more);
    }

    cell.addEventListener('click', () => openModal(null, date));
    elements.calendarGrid.appendChild(cell);
  });

  renderAgenda();
  renderStats();
}

function renderAgenda() {
  const filtered = filterEvents(state.events).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.time.localeCompare(b.time));
  elements.agendaList.innerHTML = '';

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'agenda-card';
    empty.innerHTML = '<p>目前沒有符合條件的行程，試試新增新行程或調整搜尋。</p>';
    elements.agendaList.appendChild(empty);
    return;
  }

  filtered.forEach((event) => {
    const row = document.createElement('div');
    row.className = 'event-row';

    const info = document.createElement('div');
    info.className = 'event-info';
    info.innerHTML = `<strong>${event.title}</strong>
      <span>${new Date(event.date).toLocaleDateString('zh-TW', { weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric' })} ${event.time}${event.endTime ? ' - ' + event.endTime : ''}</span>
      <span>${event.type.charAt(0).toUpperCase() + event.type.slice(1)} ${event.description ? '· ' + event.description : ''}</span>`;

    const actions = document.createElement('div');
    actions.className = 'event-actions';
    const editBtn = document.createElement('button');
    editBtn.className = 'small-button';
    editBtn.textContent = '編輯';
    editBtn.addEventListener('click', () => openModal(event.id));
    actions.appendChild(editBtn);

    row.appendChild(info);
    row.appendChild(actions);
    elements.agendaList.appendChild(row);
  });
}

function renderStats() {
  const total = state.events.length;
  const todayEvents = state.events.filter((event) => new Date(event.date).toDateString() === new Date().toDateString()).length;
  const upcoming = state.events.filter((event) => new Date(event.date) >= new Date()).length;
  elements.eventCount.textContent = total;
  elements.filterStatus.textContent = `現有 ${total} 個行程，今日 ${todayEvents} 個，未來 ${upcoming} 個`; 
}

function setView(view) {
  state.view = view;
  elements.viewButtons.forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  elements.calendarPanel.classList.toggle('hidden', view === 'agenda');
  elements.agendaList.classList.toggle('hidden', view === 'month');
  renderCalendar();
}

function changeMonth(amount) {
  const next = new Date(state.currentDate);
  next.setMonth(next.getMonth() + amount);
  state.currentDate = next;
  renderCalendar();
}

function openModal(eventId = null, date = null) {
  elements.modalBackdrop.classList.add('open');
  if (eventId) {
    const event = state.events.find((item) => item.id === eventId);
    state.activeEventId = eventId;
    elements.eventTitle.value = event.title;
    elements.eventDate.value = event.date;
    elements.eventTime.value = event.time || '09:00';
    elements.eventEndTime.value = event.endTime || '';
    elements.eventType.value = event.type;
    elements.eventDescription.value = event.description;
    elements.eventReminder.checked = event.reminder;
    elements.eventId.value = event.id;
    elements.deleteEventButton.style.display = 'inline-flex';
  } else {
    state.activeEventId = null;
    elements.eventForm.reset();
    const defaultDate = date ? date.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    elements.eventDate.value = defaultDate;
    elements.eventTime.value = '09:00';
    elements.eventEndTime.value = '';
    elements.eventType.value = 'personal';
    elements.eventTitle.focus();
    elements.deleteEventButton.style.display = 'none';
  }
}

function closeModal() {
  elements.modalBackdrop.classList.remove('open');
}

function handleFormSubmit(event) {
  event.preventDefault();
  const payload = {
    id: state.activeEventId || `evt_${Date.now()}`,
    title: elements.eventTitle.value.trim(),
    date: elements.eventDate.value,
    time: elements.eventTime.value,
    endTime: elements.eventEndTime.value,
    type: elements.eventType.value,
    description: elements.eventDescription.value.trim(),
    reminder: elements.eventReminder.checked,
    createdAt: state.activeEventId ? undefined : new Date().toISOString(),
  };

  if (!payload.title) {
    alert('請輸入行程標題。');
    return;
  }

  if (state.activeEventId) {
    state.events = state.events.map((item) => (item.id === payload.id ? { ...item, ...payload } : item));
  } else {
    state.events.push(payload);
  }

  saveEvents();
  closeModal();
  renderCalendar();
  scheduleNotifications();
}

function deleteEvent() {
  if (!state.activeEventId) return;
  state.events = state.events.filter((item) => item.id !== state.activeEventId);
  saveEvents();
  closeModal();
  renderCalendar();
}

function updateSearch() {
  state.searchTerm = elements.searchInput.value.trim();
  renderCalendar();
}

function updateFilter() {
  state.filterType = elements.filterSelect.value;
  renderCalendar();
}

function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportEvents() {
  downloadJSON(state.events, `smart-calendar-events-${new Date().toISOString().slice(0,10)}.json`);
}

function importEvents() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (Array.isArray(imported)) {
          state.events = [...state.events, ...imported.map((event) => ({ ...event, id: event.id || `evt_${Date.now()}_${Math.random()}` }))];
          saveEvents();
          renderCalendar();
          alert('匯入成功！');
        } else {
          alert('檔案格式不正確。');
        }
      } catch (error) {
        alert('讀取失敗，請確認為有效 JSON 檔案。');
      }
    };
    reader.readAsText(file);
  });
  input.click();
}

function requestNotificationPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

function scheduleNotifications() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  state.events.forEach((event) => {
    if (!event.reminder || !event.time) return;
    const eventDate = new Date(`${event.date}T${event.time}`);
    const diff = eventDate.getTime() - now.getTime();
    if (diff > 0 && diff <= 1000 * 60 * 60 * 24) {
      setTimeout(() => {
        new Notification('行程提醒', {
          body: `${event.title} - ${event.time} ${event.description || ''}`,
          badge: '',
        });
      }, diff);
    }
  });
}

function wireEvents() {
  elements.prevMonth.addEventListener('click', () => changeMonth(-1));
  elements.nextMonth.addEventListener('click', () => changeMonth(1));
  elements.viewButtons.forEach((button) => {
    button.addEventListener('click', () => setView(button.dataset.view));
  });
  elements.addEventButton.addEventListener('click', () => openModal());
  elements.modalBackdrop.addEventListener('click', (event) => {
    if (event.target === elements.modalBackdrop) closeModal();
  });
  elements.eventForm.addEventListener('submit', handleFormSubmit);
  elements.deleteEventButton.addEventListener('click', deleteEvent);
  elements.searchInput.addEventListener('input', updateSearch);
  elements.filterSelect.addEventListener('change', updateFilter);
  elements.exportButton.addEventListener('click', exportEvents);
  elements.importButton.addEventListener('click', importEvents);
}

function init() {
  loadEvents();
  requestNotificationPermission();
  wireEvents();
  setView('month');
  scheduleNotifications();
}

init();
