// NotesApp State and Interaction Logic

document.addEventListener('DOMContentLoaded', () => {
    // -----------------------------------------
    // 1. Mobile Navigation Menu Toggle (Preserved & Enhanced)
    // -----------------------------------------
    const menuToggle = document.getElementById('menu-toggle');
    const navMenu = document.getElementById('nav-menu');

    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            
            // Toggle the FontAwesome icon
            const icon = menuToggle.querySelector('i');
            if (navMenu.classList.contains('active')) {
                icon.className = 'fas fa-times';
            } else {
                icon.className = 'fas fa-bars';
            }
        });
    }

    // Close mobile menu automatically when any sidebar action button is clicked
    const navButtons = document.querySelectorAll('.sidebar-nav-item button');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (navMenu && navMenu.classList.contains('active')) {
                navMenu.classList.remove('active');
                const icon = menuToggle.querySelector('i');
                if (icon) icon.className = 'fas fa-bars';
            }
        });
    });


    // -----------------------------------------
    // 2. Application State & Theme Management
    // -----------------------------------------
    let notes = [];
    let currentFilterCategory = 'all';
    let currentFilterTag = 'all';
    let currentSearchQuery = '';
    let currentSort = 'newest';
    let editingNoteId = null;
    let modalChecklistItems = [];

    // Theme Elements
    const themeToggleBtn = document.getElementById('theme-toggle');
    const htmlElement = document.documentElement;

    // Load Theme
    const savedTheme = localStorage.getItem('notes-theme') || 'light';
    htmlElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = htmlElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        htmlElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('notes-theme', newTheme);
        updateThemeIcon(newTheme);
    });

    function updateThemeIcon(theme) {
        const icon = themeToggleBtn.querySelector('i');
        if (theme === 'dark') {
            icon.className = 'fas fa-sun';
            themeToggleBtn.setAttribute('title', 'Switch to Light Mode');
        } else {
            icon.className = 'fas fa-moon';
            themeToggleBtn.setAttribute('title', 'Switch to Dark Mode');
        }
    }


    // -----------------------------------------
    // 3. Sample Notes Initialization
    // -----------------------------------------
    const sampleNotes = [
        {
            id: 'sample-1',
            title: 'Welcome to NotesSphere! 🚀',
            body: 'NotesSphere is a premium notes manager. Organize your thoughts, projects, and plans elegantly.\n\n✨ Features:\n• Custom Color coding\n• Pin important items to the top\n• Checklists for task tracking\n• Category filters & tags\n• Automatic Dark Mode support\n• Local Storage persistence',
            type: 'text',
            category: 'ideas',
            color: 'blue',
            tags: ['guide', 'notes', 'sphere'],
            isPinned: true,
            isFavorite: true,
            isArchived: false,
            isTrashed: false,
            createdAt: new Date(Date.now() - 3600000 * 3).toISOString() // 3 hours ago
        },
        {
            id: 'sample-2',
            title: 'Weekly Groceries 🛒',
            type: 'checklist',
            checklist: [
                { text: 'Fresh spinach & kale', completed: true },
                { text: 'Almond milk (unsweetened)', completed: false },
                { text: 'Greek yogurt', completed: false },
                { text: 'Avocados & Bananas', completed: true },
                { text: 'Organic coffee beans', completed: false }
            ],
            category: 'personal',
            color: 'green',
            tags: ['shopping', 'todo'],
            isPinned: false,
            isFavorite: false,
            isArchived: false,
            isTrashed: false,
            createdAt: new Date(Date.now() - 3600000 * 12).toISOString() // 12 hours ago
        },
        {
            id: 'sample-3',
            title: 'Project Launch Checklist 📁',
            type: 'checklist',
            checklist: [
                { text: 'Finalize README.md', completed: true },
                { text: 'Initialize Git Repository', completed: true },
                { text: 'Verify build on Localhost', completed: false },
                { text: 'Deploy to GitHub', completed: false }
            ],
            category: 'work',
            color: 'yellow',
            tags: ['work', 'git', 'release'],
            isPinned: false,
            isFavorite: true,
            isArchived: false,
            isTrashed: false,
            createdAt: new Date().toISOString() // just now
        }
    ];

    // Load notes from localStorage or initialize with sample notes
    function loadNotes() {
        const stored = localStorage.getItem('notessphere-data');
        if (stored) {
            notes = JSON.parse(stored);
        } else {
            notes = sampleNotes;
            saveNotesToStorage();
        }
    }

    function saveNotesToStorage() {
        localStorage.setItem('notessphere-data', JSON.stringify(notes));
    }


    // -----------------------------------------
    // 4. Modal and Editor Logic
    // -----------------------------------------
    const noteModal = document.getElementById('note-modal');
    const btnAddNote = document.getElementById('btn-add-note');
    const modalClose = document.getElementById('modal-close');
    const btnCancelNote = document.getElementById('btn-cancel-note');
    const btnSaveNote = document.getElementById('btn-save-note');
    const modalTitleElement = document.getElementById('modal-title');

    // Form inputs
    const formTitle = document.getElementById('note-form-title');
    const formCategory = document.getElementById('note-form-category');
    const formBody = document.getElementById('note-form-body');
    const formTags = document.getElementById('note-form-tags');
    const colorPickerContainer = document.getElementById('color-picker');
    
    // Type toggles
    const radioText = document.querySelector('input[value="text"]');
    const radioChecklist = document.querySelector('input[value="checklist"]');
    const textContentGroup = document.getElementById('text-content-group');
    const checklistContentGroup = document.getElementById('checklist-content-group');

    // Todo/Checklist elements
    const newTodoItemInput = document.getElementById('new-todo-item');
    const btnAddTodo = document.getElementById('btn-add-todo');
    const todoItemsList = document.getElementById('todo-items-list');

    // Set active color variable
    let selectedColor = 'default';

    // Show/Hide Modal
    function openModal(isEdit = false, noteToEdit = null) {
        noteModal.classList.add('active');
        document.body.style.overflow = 'hidden';

        if (isEdit && noteToEdit) {
            editingNoteId = noteToEdit.id;
            modalTitleElement.textContent = 'Edit Note';
            formTitle.value = noteToEdit.title;
            formCategory.value = noteToEdit.category;
            
            // Format type
            if (noteToEdit.type === 'checklist') {
                radioChecklist.checked = true;
                textContentGroup.style.display = 'none';
                checklistContentGroup.style.display = 'flex';
                modalChecklistItems = [...noteToEdit.checklist];
                renderModalChecklist();
                formBody.value = '';
            } else {
                radioText.checked = true;
                textContentGroup.style.display = 'flex';
                checklistContentGroup.style.display = 'none';
                formBody.value = noteToEdit.body;
                modalChecklistItems = [];
                todoItemsList.innerHTML = '';
            }
            
            // Color picker selection
            selectedColor = noteToEdit.color || 'default';
            updateColorPickerUI();

            // Tags
            formTags.value = noteToEdit.tags.join(', ');
        } else {
            editingNoteId = null;
            modalTitleElement.textContent = 'Create New Note';
            formTitle.value = '';
            formCategory.value = 'personal';
            radioText.checked = true;
            textContentGroup.style.display = 'flex';
            checklistContentGroup.style.display = 'none';
            formBody.value = '';
            modalChecklistItems = [];
            todoItemsList.innerHTML = '';
            selectedColor = 'default';
            updateColorPickerUI();
            formTags.value = '';
        }
    }

    function closeModal() {
        noteModal.classList.remove('active');
        document.body.style.overflow = 'auto';
        editingNoteId = null;
        modalChecklistItems = [];
    }

    // Modal Events
    btnAddNote.addEventListener('click', () => openModal(false));
    modalClose.addEventListener('click', closeModal);
    btnCancelNote.addEventListener('click', closeModal);

    // Format selection triggers
    radioText.addEventListener('change', () => {
        textContentGroup.style.display = 'flex';
        checklistContentGroup.style.display = 'none';
    });

    radioChecklist.addEventListener('change', () => {
        textContentGroup.style.display = 'none';
        checklistContentGroup.style.display = 'flex';
        renderModalChecklist();
    });

    // Color picker action
    colorPickerContainer.addEventListener('click', (e) => {
        const option = e.target.closest('.color-option');
        if (!option) return;
        
        selectedColor = option.dataset.color;
        updateColorPickerUI();
    });

    function updateColorPickerUI() {
        const options = colorPickerContainer.querySelectorAll('.color-option');
        options.forEach(opt => {
            if (opt.dataset.color === selectedColor) {
                opt.classList.add('selected');
            } else {
                opt.classList.remove('selected');
            }
        });
    }

    // Modal Checklist Construction
    btnAddTodo.addEventListener('click', addChecklistItemFromInput);
    newTodoItemInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addChecklistItemFromInput();
        }
    });

    function addChecklistItemFromInput() {
        const text = newTodoItemInput.value.trim();
        if (!text) return;
        
        modalChecklistItems.push({ text: text, completed: false });
        newTodoItemInput.value = '';
        renderModalChecklist();
    }

    function renderModalChecklist() {
        todoItemsList.innerHTML = '';
        modalChecklistItems.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = 'checklist-builder-item';
            
            li.innerHTML = `
                <div class="checklist-builder-item-left">
                    <input type="checkbox" ${item.completed ? 'checked' : ''} data-index="${index}">
                    <span style="font-size: 0.95rem; ${item.completed ? 'text-decoration: line-through; color: var(--text-muted);' : ''}">${escapeHtml(item.text)}</span>
                </div>
                <button class="btn-delete-todo" data-index="${index}" style="color: var(--accent);"><i class="fas fa-trash-alt"></i></button>
            `;
            
            // Toggle checklist items in modal editor
            li.querySelector('input[type="checkbox"]').addEventListener('change', (e) => {
                modalChecklistItems[index].completed = e.target.checked;
                renderModalChecklist();
            });

            // Delete item
            li.querySelector('.btn-delete-todo').addEventListener('click', () => {
                modalChecklistItems.splice(index, 1);
                renderModalChecklist();
            });

            todoItemsList.appendChild(li);
        });
    }

    // Save Note Event
    btnSaveNote.addEventListener('click', () => {
        const title = formTitle.value.trim() || 'Untitled Note';
        const category = formCategory.value;
        const noteType = radioText.checked ? 'text' : 'checklist';
        const body = formBody.value.trim();
        
        // Parsing Tags
        const tags = formTags.value
            .split(',')
            .map(t => t.trim().toLowerCase())
            .filter(t => t.length > 0);

        if (noteType === 'text' && !body && title === 'Untitled Note') {
            alert('Please add some content to save your note.');
            return;
        }

        if (noteType === 'checklist' && modalChecklistItems.length === 0 && title === 'Untitled Note') {
            alert('Please add at least one task item to save the checklist.');
            return;
        }

        if (editingNoteId) {
            // Edit note
            const idx = notes.findIndex(n => n.id === editingNoteId);
            if (idx !== -1) {
                notes[idx] = {
                    ...notes[idx],
                    title,
                    category,
                    type: noteType,
                    body: noteType === 'text' ? body : '',
                    checklist: noteType === 'checklist' ? modalChecklistItems : [],
                    color: selectedColor,
                    tags
                };
            }
        } else {
            // New note
            const newNote = {
                id: 'note-' + Date.now(),
                title,
                category,
                type: noteType,
                body: noteType === 'text' ? body : '',
                checklist: noteType === 'checklist' ? modalChecklistItems : [],
                color: selectedColor,
                tags,
                isPinned: false,
                isFavorite: false,
                isArchived: false,
                isTrashed: false,
                createdAt: new Date().toISOString()
            };
            notes.unshift(newNote);
        }

        saveNotesToStorage();
        closeModal();
        renderApp();
    });


    // -----------------------------------------
    // 5. Sidebar and Navigation Logic
    // -----------------------------------------
    const sidebarItems = document.querySelectorAll('.sidebar-nav-item');
    const notesSectionTitle = document.getElementById('notes-section-title');

    sidebarItems.forEach(item => {
        item.addEventListener('click', () => {
            sidebarItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            currentFilterCategory = item.dataset.category;
            currentFilterTag = 'all'; // reset tag filter
            
            // Reset active state for tags
            updateTagsActiveUI();
            
            // Update section title description
            updateSectionTitleText();
            
            renderApp();
        });
    });

    function updateSectionTitleText() {
        let iconHtml = '<i class="fas fa-sticky-note"></i> ';
        let text = 'All Notes';
        
        switch (currentFilterCategory) {
            case 'all':
                iconHtml = '<i class="fas fa-th-large"></i> ';
                text = 'All Notes';
                break;
            case 'favorites':
                iconHtml = '<i class="fas fa-star" style="color: var(--warning);"></i> ';
                text = 'Favorites';
                break;
            case 'work':
                iconHtml = '<i class="fas fa-briefcase"></i> ';
                text = 'Work Notes';
                break;
            case 'personal':
                iconHtml = '<i class="fas fa-user"></i> ';
                text = 'Personal Notes';
                break;
            case 'ideas':
                iconHtml = '<i class="fas fa-lightbulb"></i> ';
                text = 'Ideas & Drafts';
                break;
            case 'archive':
                iconHtml = '<i class="fas fa-archive"></i> ';
                text = 'Archived Notes';
                break;
            case 'trash':
                iconHtml = '<i class="fas fa-trash-alt"></i> ';
                text = 'Recycle Bin';
                break;
        }

        if (currentFilterTag !== 'all') {
            text += ` — Tagged: #${currentFilterTag}`;
        }
        
        notesSectionTitle.innerHTML = iconHtml + text;
    }


    // -----------------------------------------
    // 6. Search and Sorting Elements
    // -----------------------------------------
    const searchBar = document.getElementById('search-bar');
    const sortSelect = document.getElementById('sort-select');

    searchBar.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value.toLowerCase().trim();
        renderApp();
    });

    sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderApp();
    });


    // -----------------------------------------
    // 7. Core Application Rendering engine
    // -----------------------------------------
    const notesGrid = document.getElementById('notes-grid');
    const pinnedSection = document.getElementById('pinned-section');
    const pinnedNotesGrid = document.getElementById('pinned-notes-grid');
    const sidebarTagsList = document.getElementById('sidebar-tags');

    function renderApp() {
        // Step A: Load/extract tags from active (non-trashed) notes and render sidebar
        renderSidebarTags();

        // Step B: Filter notes based on current filters (Category, Tag, Search)
        let filteredNotes = notes.filter(note => {
            // Category filter
            if (currentFilterCategory === 'trash') {
                if (!note.isTrashed) return false;
            } else if (currentFilterCategory === 'archive') {
                if (note.isArchived || note.isTrashed) {
                    if (note.isTrashed) return false;
                } else {
                    return false;
                }
            } else if (currentFilterCategory === 'favorites') {
                if (!note.isFavorite || note.isTrashed || note.isArchived) return false;
            } else if (currentFilterCategory !== 'all') {
                if (note.category !== currentFilterCategory || note.isTrashed || note.isArchived) return false;
            } else {
                // 'all' category (shows active notes)
                if (note.isTrashed || note.isArchived) return false;
            }

            // Tag filter
            if (currentFilterTag !== 'all') {
                if (!note.tags || !note.tags.includes(currentFilterTag)) return false;
            }

            // Search query filter
            if (currentSearchQuery) {
                const titleMatch = note.title && note.title.toLowerCase().includes(currentSearchQuery);
                const bodyMatch = note.body && note.body.toLowerCase().includes(currentSearchQuery);
                const tagMatch = note.tags && note.tags.some(t => t.toLowerCase().includes(currentSearchQuery));
                
                // For checklists, match items too
                let checklistMatch = false;
                if (note.type === 'checklist' && note.checklist) {
                    checklistMatch = note.checklist.some(item => item.text.toLowerCase().includes(currentSearchQuery));
                }

                if (!titleMatch && !bodyMatch && !tagMatch && !checklistMatch) return false;
            }

            return true;
        });

        // Step C: Sort notes
        filteredNotes.sort((a, b) => {
            if (currentSort === 'newest') {
                return new Date(b.createdAt) - new Date(a.createdAt);
            } else if (currentSort === 'oldest') {
                return new Date(a.createdAt) - new Date(b.createdAt);
            } else if (currentSort === 'alphabetical') {
                return a.title.localeCompare(b.title);
            }
            return 0;
        });

        // Step D: Split into Pinned and Unpinned (only active, non-trashed, non-archived section shows Pinned layout)
        const canShowPinnedLayout = (currentFilterCategory !== 'trash' && currentFilterCategory !== 'archive');
        
        let pinnedNotes = [];
        let regularNotes = [];

        if (canShowPinnedLayout) {
            pinnedNotes = filteredNotes.filter(n => n.isPinned);
            regularNotes = filteredNotes.filter(n => !n.isPinned);
        } else {
            regularNotes = filteredNotes;
        }

        // Step E: Render Pinned Notes Grid
        if (pinnedNotes.length > 0) {
            pinnedSection.style.display = 'block';
            renderNotesToGrid(pinnedNotes, pinnedNotesGrid);
        } else {
            pinnedSection.style.display = 'none';
            pinnedNotesGrid.innerHTML = '';
        }

        // Step F: Render Regular Notes Grid
        if (regularNotes.length > 0) {
            renderNotesToGrid(regularNotes, notesGrid);
        } else {
            if (pinnedNotes.length > 0) {
                // If there are pinned notes but no regular notes, don't show empty state
                notesGrid.innerHTML = '';
            } else {
                // Completely empty state
                let emptyMsg = 'No notes found. Create your first note!';
                let emptyIcon = 'fa-folder-open';
                if (currentFilterCategory === 'trash') {
                    emptyMsg = 'Your Trash is empty.';
                    emptyIcon = 'fa-trash-alt';
                } else if (currentFilterCategory === 'archive') {
                    emptyMsg = 'No archived notes.';
                    emptyIcon = 'fa-archive';
                } else if (currentFilterCategory === 'favorites') {
                    emptyMsg = 'No starred notes yet.';
                    emptyIcon = 'fa-star';
                } else if (currentSearchQuery) {
                    emptyMsg = 'No results match your search query.';
                    emptyIcon = 'fa-search';
                }
                
                notesGrid.innerHTML = `
                    <div class="empty-state">
                        <i class="fas ${emptyIcon} empty-state-icon"></i>
                        <p class="empty-state-text">${emptyMsg}</p>
                    </div>
                `;
            }
        }
    }

    function renderNotesToGrid(notesList, gridContainer) {
        gridContainer.innerHTML = '';
        
        notesList.forEach(note => {
            const card = document.createElement('article');
            card.className = `note-card color-${note.color || 'default'}`;
            card.dataset.id = note.id;

            // Generate tags HTML
            let tagsHtml = '';
            if (note.tags && note.tags.length > 0) {
                tagsHtml = `<div class="note-tags">` + 
                    note.tags.map(t => `<span class="note-tag">#${escapeHtml(t)}</span>`).join('') + 
                    `</div>`;
            }

            // Generate content body (Checklist vs Text)
            let bodyHtml = '';
            if (note.type === 'checklist') {
                bodyHtml = `<ul class="note-checklist">` + 
                    note.checklist.map((item, index) => `
                        <li class="checklist-item ${item.completed ? 'completed' : ''}">
                            <input type="checkbox" ${item.completed ? 'checked' : ''} data-note-id="${note.id}" data-item-index="${index}">
                            <span>${escapeHtml(item.text)}</span>
                        </li>
                    `).join('') + 
                    `</ul>`;
            } else {
                bodyHtml = `<div class="note-body">${escapeHtml(note.body)}</div>`;
            }

            // Set Pinned and Star icons
            const pinClass = note.isPinned ? 'pinned' : '';
            const pinIcon = note.isPinned ? 'fas fa-thumbtack' : 'pushpin-icon fas fa-thumbtack';
            const favIcon = note.isFavorite ? 'fas fa-star' : 'far fa-star';
            const favColor = note.isFavorite ? 'style="color: var(--warning);"' : '';

            // Format date
            const dateStr = formatDate(note.createdAt);

            // Action Buttons based on Trash status
            let actionsHtml = '';
            if (note.isTrashed) {
                actionsHtml = `
                    <button class="note-action-btn restore-btn" title="Restore Note" aria-label="Restore"><i class="fas fa-undo"></i></button>
                    <button class="note-action-btn delete-btn" title="Delete Permanently" aria-label="Delete Permanently"><i class="fas fa-trash"></i></button>
                `;
            } else {
                actionsHtml = `
                    <button class="note-action-btn fav-btn" title="${note.isFavorite ? 'Unstar' : 'Star'}" aria-label="Favorite" ${favColor}><i class="${favIcon}"></i></button>
                    <button class="note-action-btn archive-btn" title="${note.isArchived ? 'Unarchive' : 'Archive'}" aria-label="Archive"><i class="fas ${note.isArchived ? 'fa-upload' : 'fa-archive'}"></i></button>
                    <button class="note-action-btn edit-btn" title="Edit Note" aria-label="Edit"><i class="fas fa-pen"></i></button>
                    <button class="note-action-btn delete-btn" title="Move to Trash" aria-label="Delete"><i class="fas fa-trash-alt"></i></button>
                `;
            }

            card.innerHTML = `
                <div class="note-header">
                    <h3 class="note-title">${escapeHtml(note.title)}</h3>
                    ${!note.isTrashed && !note.isArchived ? `
                        <button class="note-pin-btn ${pinClass}" title="${note.isPinned ? 'Unpin note' : 'Pin note'}" aria-label="Pin">
                            <i class="${pinIcon}"></i>
                        </button>
                    ` : ''}
                </div>
                ${bodyHtml}
                <div class="note-footer">
                    ${tagsHtml}
                    <div class="note-meta">
                        <span class="note-date">${dateStr}</span>
                        <span class="note-category-badge">${note.category}</span>
                    </div>
                    <div class="note-actions">
                        ${actionsHtml}
                    </div>
                </div>
            `;

            // Bind checklist change listeners directly
            if (note.type === 'checklist') {
                card.querySelectorAll('.checklist-item input[type="checkbox"]').forEach(checkbox => {
                    checkbox.addEventListener('change', (e) => {
                        const nId = e.target.dataset.noteId;
                        const idx = parseInt(e.target.dataset.itemIndex);
                        const noteToUpdate = notes.find(n => n.id === nId);
                        if (noteToUpdate && noteToUpdate.checklist) {
                            noteToUpdate.checklist[idx].completed = e.target.checked;
                            saveNotesToStorage();
                            renderApp();
                        }
                    });
                });
            }

            // Bind Actions Event Listeners
            // Pin Toggle
            const pinBtn = card.querySelector('.note-pin-btn');
            if (pinBtn) {
                pinBtn.addEventListener('click', () => {
                    note.isPinned = !note.isPinned;
                    saveNotesToStorage();
                    renderApp();
                });
            }

            // Favorite Star Toggle
            const favBtn = card.querySelector('.fav-btn');
            if (favBtn) {
                favBtn.addEventListener('click', () => {
                    note.isFavorite = !note.isFavorite;
                    saveNotesToStorage();
                    renderApp();
                });
            }

            // Archive Toggle
            const archiveBtn = card.querySelector('.archive-btn');
            if (archiveBtn) {
                archiveBtn.addEventListener('click', () => {
                    note.isArchived = !note.isArchived;
                    // Auto unpin if archived
                    if (note.isArchived) note.isPinned = false;
                    saveNotesToStorage();
                    renderApp();
                });
            }

            // Edit Action
            const editBtn = card.querySelector('.edit-btn');
            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    openModal(true, note);
                });
            }

            // Delete / Trash Action
            const deleteBtn = card.querySelector('.delete-btn');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', () => {
                    if (note.isTrashed) {
                        if (confirm('Are you sure you want to permanently delete this note? This action cannot be undone.')) {
                            notes = notes.filter(n => n.id !== note.id);
                        }
                    } else {
                        note.isTrashed = true;
                        note.isPinned = false; // unpin on delete
                    }
                    saveNotesToStorage();
                    renderApp();
                });
            }

            // Restore Action (Recycle bin)
            const restoreBtn = card.querySelector('.restore-btn');
            if (restoreBtn) {
                restoreBtn.addEventListener('click', () => {
                    note.isTrashed = false;
                    saveNotesToStorage();
                    renderApp();
                });
            }

            gridContainer.appendChild(card);
        });
    }

    // Extraction and rendering of Tag list in Sidebar
    function renderSidebarTags() {
        // Collect all tags from active non-trashed notes
        const tagSet = new Set();
        notes.forEach(note => {
            if (!note.isTrashed && !note.isArchived && note.tags) {
                note.tags.forEach(tag => tagSet.add(tag.toLowerCase()));
            }
        });

        // Clear and reload list
        sidebarTagsList.innerHTML = '';
        
        // Add "All" option
        const allLi = document.createElement('li');
        allLi.className = `tag-item ${currentFilterTag === 'all' ? 'active' : ''}`;
        allLi.dataset.tag = 'all';
        allLi.textContent = 'All';
        allLi.addEventListener('click', () => filterByTag('all'));
        sidebarTagsList.appendChild(allLi);

        // Add dynamic tags
        Array.from(tagSet).sort().forEach(tag => {
            const li = document.createElement('li');
            li.className = `tag-item ${currentFilterTag === tag ? 'active' : ''}`;
            li.dataset.tag = tag;
            li.textContent = `#${tag}`;
            li.addEventListener('click', () => filterByTag(tag));
            sidebarTagsList.appendChild(li);
        });
    }

    function filterByTag(tag) {
        currentFilterTag = tag;
        updateTagsActiveUI();
        updateSectionTitleText();
        renderApp();
    }

    function updateTagsActiveUI() {
        const tagItems = sidebarTagsList.querySelectorAll('.tag-item');
        tagItems.forEach(item => {
            if (item.dataset.tag === currentFilterTag) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }


    // -----------------------------------------
    // 8. Helper Functions
    // -----------------------------------------
    function escapeHtml(text) {
        if (!text) return '';
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, function(m) { return map[m]; });
    }

    function formatDate(isoString) {
        const date = new Date(isoString);
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        
        // If it was created today, show time instead
        const today = new Date();
        if (date.toDateString() === today.toDateString()) {
            return 'Today at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        
        return date.toLocaleDateString(undefined, options);
    }


    // -----------------------------------------
    // 9. Initial Load execution
    // -----------------------------------------
    loadNotes();
    renderApp();
});
