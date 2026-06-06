# TaskSphere 🌌 - Premium Personal Task Dashboard

TaskSphere is a **browser-based, feature-rich personal task management dashboard** built using vanilla **HTML5, CSS3, and JavaScript (ES6)**. Designed with a modern, glassmorphic dark-mode aesthetic, it provides users with a zero-lag experience for organizing daily tasks, managing projects, tracking performance metrics, and maintaining scheduling discipline.

---

## ✨ Features

### 📅 Advanced Task Management
* **Custom Project Lists**: Create, select, and delete customized lists (e.g., Work, Personal, Shopping, Travel) from the sidebar with automated project badge counts.
* **Due Date & Time**: Set deadline alerts for tasks using the native date-time pickers.
* **Smart Relative Formatting**: Due dates automatically format into friendly strings like:
  * **Today at HH:MM** (pulses red if overdue)
  * **Tomorrow at HH:MM**
  * **MMM DD at HH:MM**
* **Priority Classification**: Categorize tasks into **Low**, **Medium**, or **High** priority levels, color-coded for visual hierarchy.
* **Task Editing Modal**: An elegant frosted glass modal overlay that allows in-place updates for task title, project category, due date, and priority.

### 🔍 Real-Time Searching & Filtering
* **Dynamic Search Bar**: Instantly filter tasks by title as you type.
* **Sidebar Filter Navigation**: Quick-toggle views for **All Tasks**, **Today's Agenda**, **Upcoming Tasks**, and **Completed Tasks**.
* **Sub-Filter Tabs**: Filter the currently selected project list or view by status: **All**, **Pending**, **Completed**, or **Overdue**.

### 📊 Live Analytics & Statistics
* **Key Indicators**: Real-time counter cards showing total **Pending**, **Completed**, and **Overdue** tasks.
* **Completion Rate Tracker**: Dynamic percentage calculator and gradient progress bar displaying overall progress.

### 🎨 Premium Glassmorphism Design
* Radial background gradients with neon indigo/purple accents.
* Frosted glass cards using `backdrop-filter: blur` and thin border outlines.
* Highly responsive layouts collapsing into a slide-out drawer on mobile viewports.
* Elegant CSS keyframe animations, transitions, and custom checkmark morphs.

---

## 📁 File Structure

```
Todo-list/
│
├── index.html        # Unified structural layout, filter sidebar, and edit modal
├── style.css         # Styling system (variables, glassmorphic layout, priority indicators)
├── index.js          # Core JS application logic, event handlers, and data layer
└── README.md         # Documentation
```

---

## ⚙️ Architecture & Local Persistence

TaskSphere runs entirely in the client browser with no external server or build tools required. It implements a local state synchronization model:

```
                  ┌──────────────────────┐
                  │      Page Load       │
                  └──────────┬───────────┘
                             │
            ┌────────────────▼────────────────┐
            │   Load state from LocalStorage   │
            │   - tasksphere_todos_clean      │
            │   - tasksphere_lists_clean      │
            └────────────────┬────────────────┘
                             │
            ┌────────────────▼────────────────┐
            │    Calculate Stats & Render     │
            └────────────────┬────────────────┘
                             │
           ┌─────────────────┴─────────────────┐
           ▼                                   ▼
┌───────────────────────┐            ┌──────────────────┐
│  User Action (Create) │            │ User Check (Toggle)│
└──────────┬────────────┘            └─────────┬────────┘
           │                                   │
           └─────────────────┬─────────────────┘
                             │
            ┌────────────────▼────────────────┐
            │   Save State & Re-render UI     │
            └─────────────────────────────────┘
```

---

## 🛠️ How to Run

1. Clone or download the folder to your machine.
2. Locate `index.html` and double-click to run it instantly in any modern web browser (Google Chrome, Mozilla Firefox, Microsoft Edge, Safari).
3. No dependencies, setups, or servers are needed!

---

## 🎮 Keyboard & Mouse Shortcuts

* **Press Enter**: Add a task immediately when typing in the task input.
* **Press Esc**: Instantly dismiss/close the edit modal.
* **Click Backdrop**: Click anywhere outside the edit modal card to dismiss it.
* **Sidebar Hover**: Hover over any custom project list to reveal its deletion option.