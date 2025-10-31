const form = document.getElementById('form');
const titleInput = document.getElementById('title');
const dueInput = document.getElementById('due');
const tasksEl = document.getElementById('tasks');

// Pedir permiso para notificaciones
if ("Notification" in window) {
  if (Notification.permission !== "granted") {
    Notification.requestPermission().catch(() => {});
  }
}

// Cargar tareas desde localStorage
let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');

function sendNotification(title, message) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body: message });
  } else {
    console.log("Notificación omitida:", title, message);
  }
}

function render() {
  tasksEl.innerHTML = '';

  const now = Date.now();

  // Validar fechas y eliminar solo las vencidas
  tasks = tasks.filter(t => {
    const dueDate = new Date(t.due);
    return !isNaN(dueDate) && dueDate.getTime() > now;
  });

  localStorage.setItem('tasks', JSON.stringify(tasks));

  if (!tasks.length) {
    tasksEl.innerHTML = '<li>No hay tareas</li>';
    return;
  }

  // Ordenar tareas por fecha
  tasks.sort((a, b) => new Date(a.due) - new Date(b.due));

  tasks.forEach((t, index) => {
    const li = document.createElement('li');
    const hoursLeft = (new Date(t.due) - Date.now()) / (1000 * 60 * 60);

    // Notificaciones según cercanía
    if (hoursLeft <= 24 && !t.notified24) {
      sendNotification("Tarea urgente", `La tarea "${t.title}" vence en menos de 24 horas.`);
      t.notified24 = true;
    } else if (hoursLeft <= 48 && hoursLeft > 24 && !t.notified48) {
      sendNotification("Tarea próxima", `La tarea "${t.title}" vence en menos de 48 horas.`);
      t.notified48 = true;
    } else if (hoursLeft <= 192 && hoursLeft > 48 && !t.notified8d) {
      sendNotification("Tarea próxima semana", `La tarea "${t.title}" vence en menos de 8 días.`);
      t.notified8d = true;
    }

    // Colores según tiempo restante
    if (hoursLeft <= 24) {
      li.style.background = "#ffb3b3"; // rojo
    } else if (hoursLeft <= 48) {
      li.style.background = "#ffd6e7"; // rosa
    } else if (hoursLeft <= 192) {
      li.style.background = "#fff7b3"; // amarillo
    } else {
      li.style.background = "#cce0ff"; // azul
    }

    // Contenido del <li>
    li.innerHTML = `
      <div>
        <strong>${t.title}</strong> 
        <span class="small">(${new Date(t.due).toLocaleString()})</span>
      </div>
      <button class="btn-delete" data-index="${index}">Eliminar</button>
    `;

    tasksEl.appendChild(li);
  });

  // Guardar cambios después de notificaciones
  localStorage.setItem('tasks', JSON.stringify(tasks));

  // Botones de eliminar
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = btn.getAttribute('data-index');
      tasks.splice(idx, 1);
      localStorage.setItem('tasks', JSON.stringify(tasks));
      render();
    });
  });
}

// Agregar nueva tarea
form.addEventListener('submit', e => {
  e.preventDefault();

  const title = titleInput.value.trim();
  const dueValue = dueInput.value;

  if (!title || !dueValue) {
    alert("Por favor, completa todos los campos.");
    return;
  }

  const dueDate = new Date(dueValue);

  if (isNaN(dueDate)) {
    alert("Fecha no válida. Intenta de nuevo.");
    return;
  }

  const task = {
    title,
    due: dueDate.toISOString()
  };

  tasks.push(task);
  localStorage.setItem('tasks', JSON.stringify(tasks));
  render();
  form.reset();
});

// Mostrar tareas guardadas
render();

// Actualizar automáticamente cada minuto
setInterval(render, 60000);
