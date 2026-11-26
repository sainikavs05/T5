
const API_URL = "http://localhost:5000/api/tasks";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const message = document.getElementById("message");
const refreshBtn = document.getElementById("refreshBtn");

// Display messages
function showMessage(text, type = "success") {
    message.textContent = text;
    message.className = type === "success"
        ? "success-message"
        : "error-message";
}

// API request handler
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// Fetch tasks from the server
async function fetchTasks() {
    taskList.innerHTML = '<p class="loading">Loading tasks...</p>';

    try {
        const tasks = await apiRequest(API_URL);
        displayTasks(tasks);
    } catch (error) {
        taskList.innerHTML = `
            <p class="error-message">
                Unable to load tasks. Check your server.
            </p>
        `;
        showMessage(error.message, "error");
    }
}

// Display tasks on the frontend
function displayTasks(tasks) {
    if (!tasks || tasks.length === 0) {
        taskList.innerHTML = `
            <p class="empty-message">No tasks available. Add a task!</p>
        `;
        return;
    }

    taskList.innerHTML = tasks.map(task => `
        <div class="task-item ${task.completed ? "completed" : ""}"
             data-id="${task.id}">

            <div class="task-info">
                <input
                    type="checkbox"
                    class="complete-checkbox"
                    ${task.completed ? "checked" : ""}
                >

                <span class="task-title">${escapeHTML(task.title)}</span>
            </div>

            <div class="task-actions">
                <button class="edit-btn">Edit</button>
                <button class="delete-btn">Delete</button>
            </div>
        </div>
    `).join("");
}

// Prevent HTML injection
function escapeHTML(text) {
    return String(text).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Add a new task
taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = taskInput.value.trim();

    if (!title) {
        showMessage("Please enter a task.", "error");
        return;
    }

    try {
        await apiRequest(API_URL, {
            method: "POST",
            body: JSON.stringify({ title })
        });

        taskInput.value = "";
        showMessage("Task added successfully!");

        await fetchTasks();
    } catch (error) {
        showMessage(error.message, "error");
    }
});

// Handle checkbox, edit and delete actions
taskList.addEventListener("click", async (event) => {
    const taskItem = event.target.closest(".task-item");

    if (!taskItem) return;

    const taskId = taskItem.dataset.id;

    // Update task completion status
    if (event.target.classList.contains("complete-checkbox")) {
        const completed = event.target.checked;

        try {
            await apiRequest(`${API_URL}/${taskId}`, {
                method: "PUT",
                body: JSON.stringify({ completed })
            });

            showMessage("Task status updated!");
            await fetchTasks();
        } catch (error) {
            showMessage(error.message, "error");
            await fetchTasks();
        }
    }

    // Edit task
    if (event.target.classList.contains("edit-btn")) {
        const oldTitle = taskItem.querySelector(".task-title").textContent;
        const newTitle = prompt("Edit your task:", oldTitle);

        if (newTitle === null) return;

        if (!newTitle.trim()) {
            showMessage("Task title cannot be empty.", "error");
            return;
        }

        try {
            await apiRequest(`${API_URL}/${taskId}`, {
                method: "PUT",
                body: JSON.stringify({ title: newTitle.trim() })
            });

            showMessage("Task updated successfully!");
            await fetchTasks();
        } catch (error) {
            showMessage(error.message, "error");
        }
    }

    // Delete task
    if (event.target.classList.contains("delete-btn")) {
        const confirmed = confirm("Are you sure you want to delete this task?");

        if (!confirmed) return;

        try {
            await apiRequest(`${API_URL}/${taskId}`, {
                method: "DELETE"
            });

            showMessage("Task deleted successfully!");
            await fetchTasks();
        } catch (error) {
            showMessage(error.message, "error");
        }
    }
});

// Refresh tasks
refreshBtn.addEventListener("click", fetchTasks);

// Load tasks when page opens
fetchTasks();
