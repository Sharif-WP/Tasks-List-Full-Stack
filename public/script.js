class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadTasks();
    }

    bindEvents() {
        // form submission
        const form = document.getElementById('taskForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.addTask();
            });
        }

        // filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });
    }

    async loadTasks() {
        try {
            const response = await axios.get('/api/tasks');
            this.tasks = response.data || [];
            this.renderTasks();
        } catch (error) {
            console.error('Error loading tasks:', error);
            alert('Error loading tasks');
        }
    }

    async addTask() {
        const titleInput = document.getElementById('taskTitle');
        const descInput = document.getElementById('taskDescription');

        const task = {
            title: titleInput ? titleInput.value : '',
            description: descInput ? descInput.value : ''
        };

        try {
            const response = await axios.post('/api/tasks', task);
            // add the created task to the front of the list
            if (response && response.data) {
                this.tasks.unshift(response.data);
            }
            this.renderTasks();

            // reset form
            if (titleInput) titleInput.value = '';
            if (descInput) descInput.value = '';
        } catch (error) {
            console.error('Error adding task:', error);
            alert('Error adding task');
        }
    }

    async updateTaskStatus(taskId, status) {
        try {
            await axios.put(`/api/tasks/${taskId}`, { status });
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                task.status = status;
            }
            this.renderTasks();
        } catch (error) {
            console.error('Error updating task: ', error);
            alert('Error updating task');
        }
    }

    async deleteTask(taskId) {
        if (!confirm('Are you sure you want to delete this task?')) return;

        try {
            await axios.delete(`/api/tasks/${taskId}`);
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.renderTasks();
        } catch (error) {
            console.error('Error deleting task:', error);
            alert('Error deleting task');
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;

        // update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        this.renderTasks();
    }

    renderTasks() {
        const container = document.getElementById('tasksContainer');
        if (!container) return;

        const filteredTasks = this.currentFilter === 'all'
            ? this.tasks
            : this.tasks.filter(task => task.status === this.currentFilter);

        if (filteredTasks.length === 0) {
            container.innerHTML = '<p>No tasks found.</p>';
            return;
        }

        container.innerHTML = filteredTasks.map(task => `
            <div class="task-item ${task.status === 'completed' ? 'completed' : ''}">
               <div class="task-info">
                   <div class="task-title">${this.escapeHtml(task.title)}</div>
                   ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
               </div>
               <div class="task-actions">
                  <span class="task-status status-${this.escapeHtml(task.status)}">
                      ${this.escapeHtml(task.status)}
                  </span>
                  ${task.status === 'pending' ?
                    `<button class="complete-btn" onclick="taskManager.updateTaskStatus(${task.id}, 'completed')">Complete</button>` : ''
                  }
                  <button class="delete-btn" onclick="taskManager.deleteTask(${task.id})">Delete</button>
               </div>
            </div>
        `).join('');
    }

    escapeHtml(unsafe) {
        if (unsafe === null || unsafe === undefined) return '';
        return String(unsafe)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}

// initialize the task manager when the page loads
const taskManager = new TaskManager();

