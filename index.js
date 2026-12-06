document.addEventListener("DOMContentLoaded", () => {
  // ---------- State Management ----------
  function readArray(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : fallback;
    } catch {
      return fallback;
    }
  }

  let lists = readArray("tasksphere_lists_clean", [
    { id: "general", name: "General", icon: "fa-briefcase" },
    { id: "work", name: "Work", icon: "fa-laptop-code" },
    { id: "personal", name: "Personal", icon: "fa-house-user" },
  ]);

  let todos = readArray("tasksphere_todos_clean", []);

  // Active view filters
  let activeSidebarFilter = { type: "filter", value: "all" }; // type: 'filter' or 'list'
  let activeSubFilter = "all"; // 'all', 'pending', 'completed', 'overdue'
  let searchQuery = "";
  let editingTodoId = null;

  // ---------- DOM Elements ----------
  const sidebar = document.getElementById("app-sidebar");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const currentDateStr = document.getElementById("current-date-str");
  const currentViewTitle = document.getElementById("current-view-title");
  const searchInput = document.getElementById("search-input");

  // Custom lists & Add list form
  const customListsContainer = document.getElementById("custom-lists");
  const addListForm = document.getElementById("add-list-form");
  const newListInput = document.getElementById("new-list-input");

  // Stats
  const statsPending = document.getElementById("stats-pending");
  const statsCompleted = document.getElementById("stats-completed");
  const statsOverdue = document.getElementById("stats-overdue");
  const statsRatio = document.getElementById("stats-ratio");
  const statsTotalRatio = document.getElementById("stats-total-ratio");
  const progressBarFill = document.getElementById("progress-bar-fill");

  // Create Task Form
  const taskTitleInput = document.getElementById("task-title-input");
  const taskListSelect = document.getElementById("task-list-select");
  const taskDueDate = document.getElementById("task-due-date");
  const taskPrioritySelect = document.getElementById("task-priority-select");
  const addTaskBtn = document.getElementById("add-task-btn");

  // Tasks list & tabs
  const todoList = document.getElementById("todo-list");
  const filterTabs = document.querySelectorAll(".filter-tab");

  // Sidebar items
  const sidebarMenuItems = document.querySelectorAll(".menu-item[data-filter]");
  const countAllBadge = document.getElementById("count-all");
  const countTodayBadge = document.getElementById("count-today");
  const countUpcomingBadge = document.getElementById("count-upcoming");
  const countCompletedBadge = document.getElementById("count-completed");

  // Edit Modal
  const editModal = document.getElementById("edit-modal");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalCancelBtn = document.getElementById("modal-cancel-btn");
  const modalSaveBtn = document.getElementById("modal-save-btn");
  const editTaskTitle = document.getElementById("edit-task-title");
  const editTaskList = document.getElementById("edit-task-list");
  const editTaskDate = document.getElementById("edit-task-date");
  const editTaskPriority = document.getElementById("edit-task-priority");

  // ---------- Persistence ----------
  function saveTodos() {
    localStorage.setItem("tasksphere_todos_clean", JSON.stringify(todos));
  }

  // ---------- Persistence ----------
  function saveLists() {
    localStorage.setItem("tasksphere_lists_clean", JSON.stringify(lists));
  }

  // ---------- Realtime Clock / Date ----------
  function updateDateDisplay() {
    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    const today = new Date();
    currentDateStr.textContent = today.toLocaleDateString("en-US", options);
  }

  // ---------- Helper Functions ----------
  function isOverdue(todo) {
    if (todo.isCompleted || !todo.dueDate) return false;
    return new Date(todo.dueDate).getTime() < Date.now();
  }

  function formatDueDate(dateStr) {
    if (!dateStr) return { text: "No due date", status: "normal" };

    const dueDate = new Date(dateStr);
    const now = new Date();
    const diffTime = dueDate.getTime() - now.getTime();
    const isTaskOverdue = diffTime < 0;

    const timeStr = dueDate.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    const dateOptions = { month: "short", day: "numeric" };

    const isToday = dueDate.toDateString() === now.toDateString();

    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const isTomorrow = dueDate.toDateString() === tomorrow.toDateString();

    if (isToday) {
      return {
        text: `Today at ${timeStr}`,
        status: isTaskOverdue ? "overdue" : "today",
      };
    } else if (isTomorrow) {
      return {
        text: `Tomorrow at ${timeStr}`,
        status: "upcoming",
      };
    } else {
      return {
        text: `${dueDate.toLocaleDateString([], dateOptions)} at ${timeStr}`,
        status: isTaskOverdue ? "overdue" : "upcoming",
      };
    }
  }

  // ---------- Render Lists & Select Dropdowns ----------
  function renderLists() {
    customListsContainer.innerHTML = "";

    // Clear select boxes
    const previousList = taskListSelect.value;
    taskListSelect.innerHTML = "";
    editTaskList.innerHTML = "";

    lists.forEach((list) => {
      // 1. Render in sidebar
      const li = document.createElement("li");
      li.className = `menu-item`;
      if (
        activeSidebarFilter.type === "list" &&
        activeSidebarFilter.value === list.id
      ) {
        li.classList.add("active");
      }
      li.setAttribute("data-list-id", list.id);

      const itemLeft = document.createElement("div");
      itemLeft.className = "menu-item-left";

      const icon = document.createElement("i");
      icon.className = `fa-solid ${list.icon || "fa-list"}`;

      const span = document.createElement("span");
      span.textContent = list.name;

      itemLeft.appendChild(icon);
      itemLeft.appendChild(span);
      li.appendChild(itemLeft);

      // Add task count for list
      const listCount = todos.filter((t) => t.categoryId === list.id).length;
      const countSpan = document.createElement("span");
      countSpan.className = "badge-count";
      countSpan.textContent = listCount;
      li.appendChild(countSpan);

      // Add delete option if not 'general'
      if (list.id !== "general") {
        const deleteIcon = document.createElement("i");
        deleteIcon.className = "fa-solid fa-trash-can list-item-delete";
        deleteIcon.title = "Delete list & tasks";

        // Stop propagation to prevent selecting the list when deleting
        deleteIcon.addEventListener("click", (e) => {
          e.stopPropagation();
          deleteList(list.id);
        });

        // Append delete icon inside, but space it
        li.appendChild(deleteIcon);
      }

      // Add select/click event listener to menu item
      li.addEventListener("click", () => {
        activeSidebarFilter = { type: "list", value: list.id };
        activeSubFilter = "all"; // reset main tabs filter

        // Update tabs active state
        filterTabs.forEach((t) => t.classList.remove("active"));
        document
          .querySelector('.filter-tab[data-subfilter="all"]')
          .classList.add("active");

        updateSidebarActiveStyles();
        renderAll();
        // On mobile, collapse sidebar
        sidebar.classList.remove("active");
      });

      customListsContainer.appendChild(li);

      // 2. Render options in Create task dropdown
      const optCreate = document.createElement("option");
      optCreate.value = list.id;
      optCreate.textContent = list.name;
      taskListSelect.appendChild(optCreate);

      // 3. Render options in Edit task dropdown
      const optEdit = document.createElement("option");
      optEdit.value = list.id;
      optEdit.textContent = list.name;
      editTaskList.appendChild(optEdit);
    });
    const targetList = activeSidebarFilter.type === "list" ? activeSidebarFilter.value : previousList;
    if (lists.some((list) => list.id === targetList)) taskListSelect.value = targetList;
  }

  function deleteList(listId) {
    if (
      confirm(
        "Are you sure you want to delete this project list? All tasks in this list will be deleted!",
      )
    ) {
      // Remove tasks associated with list
      todos = todos.filter((t) => t.categoryId !== listId);
      // Remove list
      lists = lists.filter((l) => l.id !== listId);

      saveTodos();
      saveLists();

      // If deleted list was currently active, reset to 'all' tasks
      if (
        activeSidebarFilter.type === "list" &&
        activeSidebarFilter.value === listId
      ) {
        activeSidebarFilter = { type: "filter", value: "all" };
      }

      renderAll();
    }
  }

  // ---------- Render Sidebar Badge Counts ----------
  function updateSidebarActiveStyles() {
    // Reset all sidebar active classes
    sidebarMenuItems.forEach((item) => item.classList.remove("active"));
    document
      .querySelectorAll("#custom-lists .menu-item")
      .forEach((item) => item.classList.remove("active"));

    if (activeSidebarFilter.type === "filter") {
      const activeEl = document.querySelector(
        `.menu-item[data-filter="${activeSidebarFilter.value}"]`,
      );
      if (activeEl) activeEl.classList.add("active");

      // Update Title
      if (activeSidebarFilter.value === "all")
        currentViewTitle.textContent = "All Tasks";
      else if (activeSidebarFilter.value === "today")
        currentViewTitle.textContent = "Today's Agenda";
      else if (activeSidebarFilter.value === "upcoming")
        currentViewTitle.textContent = "Upcoming Tasks";
      else if (activeSidebarFilter.value === "completed")
        currentViewTitle.textContent = "Completed Tasks";
    } else {
      const activeEl = document.querySelector(
        `#custom-lists .menu-item[data-list-id="${activeSidebarFilter.value}"]`,
      );
      if (activeEl) activeEl.classList.add("active");

      const currentListObj = lists.find(
        (l) => l.id === activeSidebarFilter.value,
      );
      currentViewTitle.textContent = currentListObj
        ? currentListObj.name
        : "Project Tasks";
    }
  }

  function renderSidebarBadges() {
    // 1. All Tasks
    countAllBadge.textContent = todos.length;

    // 2. Today Tasks
    const todayStr = new Date().toDateString();
    const todayCount = todos.filter((t) => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate).toDateString() === todayStr;
    }).length;
    countTodayBadge.textContent = todayCount;

    // 3. Upcoming Tasks
    const nowTime = Date.now();
    const upcomingCount = todos.filter((t) => {
      if (!t.dueDate || t.isCompleted) return false;
      return new Date(t.dueDate).getTime() > nowTime;
    }).length;
    countUpcomingBadge.textContent = upcomingCount;

    // 4. Completed Tasks
    const completedCount = todos.filter((t) => t.isCompleted).length;
    countCompletedBadge.textContent = completedCount;
  }

  // ---------- Render Statistics Dashboard ----------
  function renderStats() {
    // Total pending tasks
    const pendingCount = todos.filter((t) => !t.isCompleted).length;
    statsPending.textContent = pendingCount;

    // Total completed tasks
    const completedCount = todos.filter((t) => t.isCompleted).length;
    statsCompleted.textContent = completedCount;

    // Total overdue tasks (pending and date in the past)
    const overdueCount = todos.filter((t) => isOverdue(t)).length;
    statsOverdue.textContent = overdueCount;

    // Completion percentage & ratio
    const totalCount = todos.length;
    statsTotalRatio.textContent = `${completedCount}/${totalCount}`;

    let percentage = 0;
    if (totalCount > 0) {
      percentage = Math.round((completedCount / totalCount) * 100);
    }
    statsRatio.textContent = `${percentage}%`;
    progressBarFill.style.width = `${percentage}%`;
  }

  // ---------- Render Tasks List ----------
  function renderTodos() {
    todoList.innerHTML = "";

    // Filter tasks based on current sidebar settings
    let filteredTodos = todos;

    // 1. Sidebar Category/Filter sorting
    if (activeSidebarFilter.type === "filter") {
      const val = activeSidebarFilter.value;
      if (val === "today") {
        const todayStr = new Date().toDateString();
        filteredTodos = filteredTodos.filter(
          (t) => t.dueDate && new Date(t.dueDate).toDateString() === todayStr,
        );
      } else if (val === "upcoming") {
        const nowTime = Date.now();
        filteredTodos = filteredTodos.filter(
          (t) => !t.isCompleted && t.dueDate && new Date(t.dueDate).getTime() > nowTime,
        );
      } else if (val === "completed") {
        filteredTodos = filteredTodos.filter((t) => t.isCompleted);
      }
    } else {
      // List filter
      filteredTodos = filteredTodos.filter(
        (t) => t.categoryId === activeSidebarFilter.value,
      );
    }

    // 2. Sub-filter tab sorting (All, Pending, Completed, Overdue)
    if (activeSubFilter === "pending") {
      filteredTodos = filteredTodos.filter((t) => !t.isCompleted);
    } else if (activeSubFilter === "completed") {
      filteredTodos = filteredTodos.filter((t) => t.isCompleted);
    } else if (activeSubFilter === "overdue") {
      filteredTodos = filteredTodos.filter((t) => isOverdue(t));
    }

    // 3. Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filteredTodos = filteredTodos.filter((t) =>
        t.title.toLowerCase().includes(query),
      );
    }

    // 4. Sort tasks:
    // Completed goes to the bottom.
    // Active tasks: Overdue first, then sorted by priority (High -> Med -> Low), then by due date.
    filteredTodos = [...filteredTodos].sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) {
        return a.isCompleted ? 1 : -1;
      }

      if (!a.isCompleted && isOverdue(a) !== isOverdue(b)) return isOverdue(a) ? -1 : 1;

      // Both active or both completed
      // Sort by priority levels
      const priorityWeight = { high: 3, medium: 2, low: 1 };
      const weightA = priorityWeight[a.priority] || 2;
      const weightB = priorityWeight[b.priority] || 2;

      if (weightA !== weightB) {
        return weightB - weightA; // High priority first
      }

      // If priority is equal, sort by due date (earlier date first)
      if (!a.dueDate) return b.dueDate ? 1 : 0;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });

    // Handle Empty State
    if (filteredTodos.length === 0) {
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "empty-state";

      const icon = document.createElement("div");
      icon.className = "empty-state-icon";
      icon.innerHTML = '<i class="fa-solid fa-wind"></i>';

      const title = document.createElement("h3");
      title.textContent = "All clear!";

      const desc = document.createElement("p");
      desc.textContent = searchQuery
        ? "No tasks matched your search query."
        : "No tasks found in this view. Go ahead and add one!";

      emptyDiv.appendChild(icon);
      emptyDiv.appendChild(title);
      emptyDiv.appendChild(desc);
      todoList.appendChild(emptyDiv);
      return;
    }

    // Render cards
    filteredTodos.forEach((todo) => {
      const card = document.createElement("li");
      card.className = `task-item`;
      if (todo.isCompleted) {
        card.classList.add("completed-state");
      }

      // Left Column (Checkbox + Content)
      const leftCol = document.createElement("div");
      leftCol.className = "task-item-left";

      // Checkbox container
      const checkboxLabel = document.createElement("label");
      checkboxLabel.className = "checkbox-container";

      const checkboxInput = document.createElement("input");
      checkboxInput.type = "checkbox";
      checkboxInput.checked = todo.isCompleted;

      const checkmarkSpan = document.createElement("span");
      checkmarkSpan.className = "checkmark";

      checkboxInput.addEventListener("change", () => {
        todo.isCompleted = checkboxInput.checked;
        saveTodos();
        renderAll();
      });

      checkboxLabel.appendChild(checkboxInput);
      checkboxLabel.appendChild(checkmarkSpan);
      leftCol.appendChild(checkboxLabel);

      // Task text content details
      const content = document.createElement("div");
      content.className = "task-content";

      const titleSpan = document.createElement("span");
      titleSpan.className = "task-title";
      titleSpan.textContent = todo.title;
      content.appendChild(titleSpan);

      // Meta badge row
      const metaRow = document.createElement("div");
      metaRow.className = "task-meta";

      // 1. List/Project Badge
      const matchedList = lists.find((l) => l.id === todo.categoryId);
      const listBadge = document.createElement("span");
      listBadge.className = "meta-badge list-badge";
      const listIcon = document.createElement("i");
      listIcon.className = `fa-solid ${matchedList?.icon || "fa-list"}`;
      listBadge.append(listIcon, ` ${matchedList?.name ?? "General"}`);
      metaRow.appendChild(listBadge);

      // 2. Due Date Badge
      const dateInfo = formatDueDate(todo.dueDate);
      const dateBadge = document.createElement("span");
      dateBadge.className = `meta-badge date-badge`;
      if (dateInfo.status === "overdue") {
        dateBadge.classList.add("overdue-badge");
        dateBadge.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> ${dateInfo.text}`;
      } else if (dateInfo.status === "today") {
        dateBadge.classList.add("today-badge");
        dateBadge.innerHTML = `<i class="fa-solid fa-calendar-day"></i> ${dateInfo.text}`;
      } else {
        dateBadge.innerHTML = `<i class="fa-solid fa-calendar-days"></i> ${dateInfo.text}`;
      }
      metaRow.appendChild(dateBadge);

      // 3. Priority dot
      const priorityIndicator = document.createElement("span");
      priorityIndicator.className = `priority-indicator priority-${todo.priority}`;
      priorityIndicator.textContent =
        todo.priority.charAt(0).toUpperCase() + todo.priority.slice(1);
      metaRow.appendChild(priorityIndicator);

      content.appendChild(metaRow);
      leftCol.appendChild(content);
      card.appendChild(leftCol);

      // Right Column (Actions)
      const actionsDiv = document.createElement("div");
      actionsDiv.className = "task-actions";

      // Edit Button
      const editBtn = document.createElement("button");
      editBtn.className = "action-btn edit-btn";
      editBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i>';
      editBtn.title = "Edit task";
      editBtn.addEventListener("click", () => openEditModal(todo));

      // Delete Button
      const deleteBtn = document.createElement("button");
      deleteBtn.className = "action-btn delete-btn";
      deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      deleteBtn.title = "Delete task";
      deleteBtn.addEventListener("click", () => {
        if (confirm("Are you sure you want to delete this task?")) {
          todos = todos.filter((t) => t.id !== todo.id);
          saveTodos();
          renderAll();
        }
      });

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);
      card.appendChild(actionsDiv);

      todoList.appendChild(card);
    });
  }

  // ---------- Combined Render Function ----------
  function renderAll() {
    renderLists();
    updateSidebarActiveStyles();
    renderSidebarBadges();
    renderStats();
    renderTodos();
  }

  // ---------- Add List Operation ----------
  addListForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = newListInput.value.trim();
    if (!name) return;

    // Custom icons array to assign semi-randomly for aesthetic variety
    const icons = [
      "fa-bullseye",
      "fa-book-bookmark",
      "fa-dumbbell",
      "fa-briefcase",
      "fa-cart-shopping",
      "fa-code",
      "fa-graduation-cap",
    ];
    const randomIcon = icons[Math.floor(Math.random() * icons.length)];

    const newList = {
      id: "list-" + Date.now(),
      name: name,
      icon: randomIcon,
    };

    lists.push(newList);
    saveLists();
    newListInput.value = "";

    // Auto switch to newly created list
    activeSidebarFilter = { type: "list", value: newList.id };
    activeSubFilter = "all";

    renderAll();
  });

  // ---------- Add Task Operation ----------
  addTaskBtn.addEventListener("click", () => {
    const title = taskTitleInput.value.trim();
    if (!title) {
      alert("Please enter a task title.");
      return;
    }

    const categoryId = taskListSelect.value;
    const dueDate = taskDueDate.value;
    const priority = taskPrioritySelect.value;

    const newTask = {
      id: Date.now(),
      title: title,
      isCompleted: false,
      categoryId: categoryId,
      dueDate: dueDate || null,
      priority: priority,
    };

    todos.push(newTask);
    saveTodos();

    // Clear creator input
    taskTitleInput.value = "";
    taskDueDate.value = "";
    taskPrioritySelect.value = "medium";

    renderAll();
  });

  // Supporting Enter key in the main title input
  taskTitleInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      addTaskBtn.click();
    }
  });

  // ---------- Edit Modal Operations ----------
  function openEditModal(todo) {
    editingTodoId = todo.id;

    // Fill modal fields
    editTaskTitle.value = todo.title;
    editTaskList.value = todo.categoryId;
    editTaskDate.value = todo.dueDate || "";
    editTaskPriority.value = todo.priority;

    // Show modal
    editModal.classList.add("active");
  }

  function closeEditModal() {
    editModal.classList.remove("active");
    editingTodoId = null;
  }

  modalCloseBtn.addEventListener("click", closeEditModal);
  modalCancelBtn.addEventListener("click", closeEditModal);

  // Close when clicking outside card
  editModal.addEventListener("click", (e) => {
    if (e.target === editModal) {
      closeEditModal();
    }
  });

  modalSaveBtn.addEventListener("click", () => {
    const newTitle = editTaskTitle.value.trim();
    if (!newTitle) {
      alert("Task title cannot be empty!");
      return;
    }

    const todoIndex = todos.findIndex((t) => t.id === editingTodoId);
    if (todoIndex !== -1) {
      todos[todoIndex].title = newTitle;
      todos[todoIndex].categoryId = editTaskList.value;
      todos[todoIndex].dueDate = editTaskDate.value || null;
      todos[todoIndex].priority = editTaskPriority.value;

      saveTodos();
      closeEditModal();
      renderAll();
    }
  });

  // ---------- Search & Subfilters Event Listeners ----------
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderTodos();
  });

  // Sidebar hardcoded filter event listeners
  sidebarMenuItems.forEach((item) => {
    item.addEventListener("click", () => {
      const filterVal = item.getAttribute("data-filter");
      activeSidebarFilter = { type: "filter", value: filterVal };
      activeSubFilter = "all"; // reset sub-tabs

      // Update sub-tabs UI active state
      filterTabs.forEach((t) => t.classList.remove("active"));
      document
        .querySelector('.filter-tab[data-subfilter="all"]')
        .classList.add("active");

      updateSidebarActiveStyles();
      renderAll();
      // Close mobile drawer
      sidebar.classList.remove("active");
    });
  });

  // Subfilter tabs (All, Pending, Completed, Overdue)
  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      filterTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeSubFilter = tab.getAttribute("data-subfilter");
      renderTodos();
    });
  });

  // ---------- Mobile Sidebar Interactions ----------
  mobileMenuBtn.addEventListener("click", () => {
    sidebar.classList.toggle("active");
  });

  // Close mobile sidebar clicking main area if active
  document.querySelector("main").addEventListener("click", () => {
    if (sidebar.classList.contains("active")) {
      sidebar.classList.remove("active");
    }
  });

  // ---------- Initialize Dashboard ----------
  updateDateDisplay();
  // Update date/time representation every minute to keep relative badges fresh
  setInterval(updateDateDisplay, 60000);

  renderAll();
});
