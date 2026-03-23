// ===== GLOBAL VARIABLES =====
let recipes = JSON.parse(localStorage.getItem('recipes')) || [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || {
    id: 1,
    name: 'Гость',
    avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face',
    favorites: []
};
let currentPage = 1;
const recipesPerPage = 6;

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    initApp();
    loadSampleRecipes();
});

function initApp() {
    // Initialize based on current page
    const path = window.location.pathname;
    
    if (path.includes('index.html') || path === '/' || path.endsWith('/')) {
        initHomePage();
    } else if (path.includes('add-recipe.html')) {
        initAddRecipePage();
    } else if (path.includes('recipe-detail.html')) {
        initRecipeDetailPage();
    } else if (path.includes('edit-recipe.html')) {
        initEditRecipePage();
    } else if (path.includes('profile.html')) {
        // Profile page will handle its own initialization
        return;
    }
    
    // Common initializations
    initMobileMenu();
    initBackToTop();
    initNotifications();
    initUserProfile();
}

// ===== HOME PAGE =====
function initHomePage() {
    displayRecipes();
    setupSearch();
    setupFilters();
    setupCategoryCards();
    setupLoadMore();
    setupAnimations();
}

function displayRecipes(page = 1) {
    const container = document.getElementById('recipesContainer');
    if (!container) return;
    
    const startIndex = (page - 1) * recipesPerPage;
    const endIndex = startIndex + recipesPerPage;
    const recipesToShow = recipes.slice(startIndex, endIndex);
    
    if (page === 1) {
        container.innerHTML = '';
    }
    
    if (recipesToShow.length === 0) {
        container.innerHTML = `
            <div class="no-recipes" style="grid-column: 1 / -1; text-align: center; padding: 60px;">
                <i class="fas fa-utensils" style="font-size: 3rem; color: var(--light-gray); margin-bottom: 20px;"></i>
                <h3 style="color: var(--dark-color); margin-bottom: 10px;">Рецептов пока нет</h3>
                <p style="color: var(--gray-color); margin-bottom: 20px;">Будьте первым, кто добавит рецепт!</p>
                <a href="add-recipe.html" class="btn btn-primary">
                    <i class="fas fa-plus-circle"></i> Добавить рецепт
                </a>
            </div>
        `;
        return;
    }
    
    recipesToShow.forEach(recipe => {
        const recipeCard = createRecipeCard(recipe);
        container.appendChild(recipeCard);
    });
    
    currentPage = page;
    updateLoadMoreButton();
}

function createRecipeCard(recipe) {
    const div = document.createElement('div');
    div.className = 'recipe-card fade-in';
    div.dataset.id = recipe.id;
    div.dataset.category = recipe.category;
    div.dataset.difficulty = recipe.difficulty;
    
    const isFavorite = currentUser.favorites.includes(recipe.id);
    
    div.innerHTML = `
        <div class="recipe-image">
            <img src="${recipe.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=200&fit=crop'}" alt="${recipe.title}">
            <span class="recipe-badge">${getCategoryIcon(recipe.category)} ${recipe.category}</span>
            <div class="recipe-actions">
                <button class="btn-action btn-favorite ${isFavorite ? 'active' : ''}" data-id="${recipe.id}">
                    <i class="fas fa-heart"></i>
                </button>
                <button class="btn-action btn-edit" onclick="editRecipe(${recipe.id})">
                    <i class="fas fa-edit"></i>
                </button>
            </div>
        </div>
        <div class="recipe-content">
            <div class="recipe-header">
                <div>
                    <h3 class="recipe-title">${recipe.title}</h3>
                    <div class="recipe-author">
                        <img src="${recipe.author?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop'}" 
                             alt="${recipe.author?.name || 'Автор'}" 
                             class="author-avatar-small">
                        <span>${recipe.author?.name || 'Гость'}</span>
                    </div>
                </div>
                <div class="recipe-rating">
                    <i class="fas fa-star" style="color: var(--accent-color);"></i>
                    <span>${recipe.rating || '4.5'}</span>
                </div>
            </div>
            <p class="recipe-description">${recipe.description}</p>
            <div class="recipe-meta">
                <div class="meta-item">
                    <i class="fas fa-clock"></i>
                    <span>${recipe.time}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-fire"></i>
                    <span>${recipe.difficulty}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-user-friends"></i>
                    <span>${recipe.servings || '4'} порции</span>
                </div>
            </div>
        </div>
    `;
    
    div.addEventListener('click', (e) => {
        if (!e.target.closest('.recipe-actions')) {
            viewRecipe(recipe.id);
        }
    });
    
    return div;
}

function getCategoryIcon(category) {
    const icons = {
        'Завтрак': '☕',
        'Обед': '🍽️',
        'Ужин': '🌙',
        'Десерт': '🍰',
        'Выпечка': '🥐',
        'Здоровое питание': '🥗',
        'Основные блюда': '🍛',
        'Салаты': '🥙',
        'Супы': '🍲'
    };
    return icons[category] || '🍳';
}

function setupSearch() {
    const searchInput = document.getElementById('mainSearch');
    if (!searchInput) return;
    
    let searchTimeout;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            filterRecipes();
        }, 300);
    });
    
    const searchBtn = document.querySelector('.search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', filterRecipes);
    }
}

function setupFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filterRecipes();
        });
    });
}

function setupCategoryCards() {
    const categoryCards = document.querySelectorAll('.category-card');
    categoryCards.forEach(card => {
        card.addEventListener('click', function() {
            const category = this.dataset.category;
            filterByCategory(category);
        });
    });
}

function filterRecipes() {
    const searchTerm = document.getElementById('mainSearch')?.value.toLowerCase() || '';
    const activeFilter = document.querySelector('.filter-btn.active')?.textContent || 'Все';
    
    const filtered = recipes.filter(recipe => {
        const matchesSearch = recipe.title.toLowerCase().includes(searchTerm) ||
                            recipe.description.toLowerCase().includes(searchTerm) ||
                            recipe.ingredients.some(ing => ing.toLowerCase().includes(searchTerm)) ||
                            recipe.tags?.some(tag => tag.toLowerCase().includes(searchTerm));
        
        let matchesFilter = true;
        if (activeFilter === 'Сегодня') {
            const today = new Date().toDateString();
            const recipeDate = new Date(recipe.createdAt).toDateString();
            matchesFilter = today === recipeDate;
        } else if (activeFilter === 'Неделя') {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            matchesFilter = new Date(recipe.createdAt) >= weekAgo;
        } else if (activeFilter === 'Месяц') {
            const monthAgo = new Date();
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            matchesFilter = new Date(recipe.createdAt) >= monthAgo;
        }
        
        return matchesSearch && matchesFilter;
    });
    
    const container = document.getElementById('recipesContainer');
    if (!container) return;
    
    container.innerHTML = '';
    filtered.slice(0, recipesPerPage).forEach(recipe => {
        const recipeCard = createRecipeCard(recipe);
        container.appendChild(recipeCard);
    });
    
    currentPage = 1;
    updateLoadMoreButton(filtered.length);
}

function filterByCategory(category) {
    const categoryMap = {
        'breakfast': 'Завтрак',
        'lunch': 'Обед',
        'dinner': 'Ужин',
        'dessert': 'Десерт',
        'baking': 'Выпечка',
        'healthy': 'Здоровое питание'
    };
    
    const categoryName = categoryMap[category] || category;
    const filtered = recipes.filter(recipe => recipe.category === categoryName);
    
    const container = document.getElementById('recipesContainer');
    if (!container) return;
    
    container.innerHTML = '';
    filtered.slice(0, recipesPerPage).forEach(recipe => {
        const recipeCard = createRecipeCard(recipe);
        container.appendChild(recipeCard);
    });
    
    currentPage = 1;
    updateLoadMoreButton(filtered.length);
}

function setupLoadMore() {
    const loadMoreBtn = document.getElementById('loadMore');
    if (!loadMoreBtn) return;
    
    loadMoreBtn.addEventListener('click', () => {
        currentPage++;
        displayRecipes(currentPage);
    });
}

function updateLoadMoreButton(totalRecipes = recipes.length) {
    const loadMoreBtn = document.getElementById('loadMore');
    if (!loadMoreBtn) return;
    
    const remaining = totalRecipes - (currentPage * recipesPerPage);
    if (remaining <= 0) {
        loadMoreBtn.style.display = 'none';
    } else {
        loadMoreBtn.style.display = 'inline-flex';
        loadMoreBtn.innerHTML = `
            <i class="fas fa-redo"></i>
            Загрузить еще (${remaining})
        `;
    }
}

// ===== RECIPE DETAIL PAGE =====
function initRecipeDetailPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const recipeId = parseInt(urlParams.get('id'));
    
    if (recipeId) {
        displayRecipeDetail(recipeId);
        setupRecipeActions(recipeId);
    } else {
        showError('Рецепт не найден');
    }
}

function displayRecipeDetail(recipeId) {
    const recipe = recipes.find(r => r.id === recipeId);
    if (!recipe) {
        showError('Рецепт не найден');
        return;
    }
    
    const container = document.getElementById('recipe-detail-container');
    if (!container) return;
    
    const isFavorite = currentUser.favorites.includes(recipeId);
    
    container.innerHTML = `
        <div class="recipe-detail__hero">
            <img src="${recipe.image || 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1200&h=500&fit=crop'}" 
                 alt="${recipe.title}" 
                 class="recipe-detail__image">
            <div class="recipe-detail__overlay">
                <h1 class="recipe-detail__title">${recipe.title}</h1>
                <div class="recipe-detail__meta">
                    <div class="recipe-detail__author">
                        <div class="author-avatar">
                            <img src="${recipe.author?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=40&h=40&fit=crop'}" 
                                 alt="${recipe.author?.name || 'Автор'}">
                        </div>
                        <span>${recipe.author?.name || 'Гость'}</span>
                    </div>
                    <div class="rating">
                        <div class="stars">
                            ${'★'.repeat(5)}
                        </div>
                        <span>${recipe.rating || '4.5'} (${recipe.reviews || 24} отзывов)</span>
                    </div>
                </div>
                <p>${recipe.description}</p>
            </div>
        </div>
        
        <div class="recipe-detail__content">
            <div class="recipe-detail__main">
                <div class="section-card">
                    <h3><i class="fas fa-info-circle"></i> Описание</h3>
                    <p>${recipe.fullDescription || recipe.description}</p>
                </div>
                
                <div class="section-card ingredients-list">
                    <h3><i class="fas fa-shopping-basket"></i> Ингредиенты</h3>
                    <ul>
                        ${recipe.ingredients.map(ing => `
                            <li>
                                <input type="checkbox" id="ing-${ing.id || Math.random()}">
                                <label for="ing-${ing.id || Math.random()}">${ing}</label>
                            </li>
                        `).join('')}
                    </ul>
                </div>
                
                <div class="section-card instructions-list">
                    <h3><i class="fas fa-list-ol"></i> Инструкция приготовления</h3>
                    <ol>
                        ${recipe.instructions.map((step, index) => `
                            <li>
                                <h4>Шаг ${index + 1}</h4>
                                <p>${step}</p>
                            </li>
                        `).join('')}
                    </ol>
                </div>
                
                ${recipe.notes ? `
                <div class="section-card">
                    <h3><i class="fas fa-lightbulb"></i> Полезные советы</h3>
                    <p>${recipe.notes}</p>
                </div>
                ` : ''}
            </div>
            
            <div class="recipe-detail__sidebar">
                <div class="section-card">
                    <h3><i class="fas fa-chart-bar"></i> Информация</h3>
                    <div class="info-grid">
                        <div class="info-item">
                            <div class="info-icon">
                                <i class="fas fa-clock"></i>
                            </div>
                            <div class="info-content">
                                <h4>Время</h4>
                                <p>${recipe.time}</p>
                            </div>
                        </div>
                        <div class="info-item">
                            <div class="info-icon">
                                <i class="fas fa-fire"></i>
                            </div>
                            <div class="info-content">
                                <h4>Сложность</h4>
                                <p>${recipe.difficulty}</p>
                            </div>
                        </div>
                        <div class="info-item">
                            <div class="info-icon">
                                <i class="fas fa-users"></i>
                            </div>
                            <div class="info-content">
                                <h4>Порции</h4>
                                <p>${recipe.servings || '4'}</p>
                            </div>
                        </div>
                        <div class="info-item">
                            <div class="info-icon">
                                <i class="fas fa-utensils"></i>
                            </div>
                            <div class="info-content">
                                <h4>Категория</h4>
                                <p>${recipe.category}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="recipe-actions__sidebar">
                        <button class="btn btn-primary btn-favorite-action ${isFavorite ? 'active' : ''}" 
                                data-id="${recipe.id}">
                            <i class="fas fa-heart"></i>
                            ${isFavorite ? 'В избранном' : 'В избранное'}
                        </button>
                        <button class="btn btn-secondary" onclick="printRecipe()">
                            <i class="fas fa-print"></i> Распечатать
                        </button>
                        <button class="btn btn-outline" onclick="editRecipe(${recipe.id})">
                            <i class="fas fa-edit"></i> Редактировать
                        </button>
                        <button class="btn btn-outline" onclick="shareRecipe(${recipe.id})">
                            <i class="fas fa-share-alt"></i> Поделиться
                        </button>
                    </div>
                </div>
                
                <div class="section-card">
                    <h3><i class="fas fa-tags"></i> Теги</h3>
                    <div class="tags">
                        ${(recipe.tags || []).map(tag => `
                            <span class="tag">${tag}</span>
                        `).join('')}
                    </div>
                </div>
                
                <div class="section-card">
                    <h3><i class="fas fa-utensil-spoon"></i> Питательная ценность</h3>
                    <div class="nutrition-facts">
                        <div class="nutrition-item">
                            <span>Калории</span>
                            <span>${recipe.nutrition?.calories || '320'} ккал</span>
                        </div>
                        <div class="nutrition-item">
                            <span>Белки</span>
                            <span>${recipe.nutrition?.protein || '15'} г</span>
                        </div>
                        <div class="nutrition-item">
                            <span>Углеводы</span>
                            <span>${recipe.nutrition?.carbs || '45'} г</span>
                        </div>
                        <div class="nutrition-item">
                            <span>Жиры</span>
                            <span>${recipe.nutrition?.fat || '12'} г</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    setupFavoriteButtons();
}

function setupRecipeActions(recipeId) {
    // Setup favorite button
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-favorite-action')) {
            const button = e.target.closest('.btn-favorite-action');
            const recipeId = parseInt(button.dataset.id);
            toggleFavorite(recipeId);
            
            if (button.classList.contains('active')) {
                button.classList.remove('active');
                button.innerHTML = '<i class="fas fa-heart"></i> В избранное';
            } else {
                button.classList.add('active');
                button.innerHTML = '<i class="fas fa-heart"></i> В избранном';
            }
        }
    });
}

// ===== ADD/EDIT RECIPE PAGES =====
function initAddRecipePage() {
    setupForm();
    setupImageUpload();
    setupIngredientManager();
}

function initEditRecipePage() {
    const urlParams = new URLSearchParams(window.location.search);
    const recipeId = parseInt(urlParams.get('id'));
    
    if (recipeId) {
        loadRecipeForEdit(recipeId);
    }
    
    setupForm();
    setupImageUpload();
    setupIngredientManager();
}

function setupForm() {
    const form = document.getElementById('recipeForm');
    if (!form) return;
    
    form.addEventListener('submit', handleFormSubmit);
    
    // Setup time input
    const timeInput = document.getElementById('time');
    if (timeInput) {
        timeInput.addEventListener('input', function() {
            const value = this.value;
            if (value && !value.includes('мин') && !value.includes('час')) {
                this.value = value + ' мин';
            }
        });
    }
}

function setupImageUpload() {
    const imageUrlInput = document.getElementById('imageUrl');
    const imagePreview = document.getElementById('imagePreview');
    
    if (imageUrlInput && imagePreview) {
        let previewTimeout;
        imageUrlInput.addEventListener('input', function() {
            clearTimeout(previewTimeout);
            previewTimeout = setTimeout(() => {
                const url = this.value.trim();
                if (url) {
                    imagePreview.innerHTML = `
                        <img src="${url}" alt="Предпросмотр" 
                             onerror="this.onerror=null; this.parentElement.innerHTML='<p style=\\'color: var(--danger-color);\\'>Не удалось загрузить изображение</p>'">
                    `;
                } else {
                    imagePreview.innerHTML = '';
                }
            }, 500);
        });
    }
}

function setupIngredientManager() {
    const container = document.getElementById('ingredientsContainer');
    const addBtn = document.getElementById('addIngredient');
    
    if (!container || !addBtn) return;
    
    addBtn.addEventListener('click', addIngredientField);
    
    // Add initial field
    if (container.children.length === 0) {
        addIngredientField();
    }
    
    // Remove ingredient
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('remove-ingredient') || 
            e.target.closest('.remove-ingredient')) {
            const btn = e.target.classList.contains('remove-ingredient') ? 
                       e.target : e.target.closest('.remove-ingredient');
            btn.closest('.ingredient-item').remove();
        }
    });
}

function addIngredientField(value = '') {
    const container = document.getElementById('ingredientsContainer');
    if (!container) return;
    
    const div = document.createElement('div');
    div.className = 'ingredient-item';
    div.innerHTML = `
        <input type="text" 
               class="form-control ingredient-input" 
               placeholder="Например: 200г муки" 
               value="${value}"
               required>
        <div class="ingredient-actions">
            <button type="button" class="btn-action btn-sm move-up">
                <i class="fas fa-arrow-up"></i>
            </button>
            <button type="button" class="btn-action btn-sm move-down">
                <i class="fas fa-arrow-down"></i>
            </button>
            <button type="button" class="remove-ingredient">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.appendChild(div);
}

function loadRecipeForEdit(recipeId) {
    const recipe = recipes.find(r => r.id === recipeId);
    if (!recipe) return;
    
    // Populate form fields
    document.getElementById('title').value = recipe.title;
    document.getElementById('description').value = recipe.description;
    document.getElementById('time').value = recipe.time;
    document.getElementById('difficulty').value = recipe.difficulty;
    document.getElementById('category').value = recipe.category;
    document.getElementById('servings').value = recipe.servings || '4';
    document.getElementById('instructions').value = recipe.instructions.join('\n');
    document.getElementById('imageUrl').value = recipe.image || '';
    
    // Populate ingredients
    const container = document.getElementById('ingredientsContainer');
    container.innerHTML = '';
    recipe.ingredients.forEach(ing => addIngredientField(ing));
    
    // Update form title
    const formTitle = document.querySelector('.form-header h2');
    if (formTitle) {
        formTitle.textContent = 'Редактировать рецепт';
    }
    
    // Update submit button
    const submitBtn = document.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Сохранить изменения';
        submitBtn.dataset.recipeId = recipeId;
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const isEdit = form.querySelector('button[type="submit"]').dataset.recipeId;
    const recipeId = isEdit ? parseInt(isEdit) : Date.now();
    
    // Collect ingredients
    const ingredients = Array.from(form.querySelectorAll('.ingredient-input'))
        .map(input => input.value.trim())
        .filter(value => value);
    
    // Collect instructions
    const instructions = form.querySelector('#instructions').value
        .split('\n')
        .map(step => step.trim())
        .filter(step => step);
    
    const recipeData = {
        id: recipeId,
        title: form.querySelector('#title').value,
        description: form.querySelector('#description').value,
        fullDescription: form.querySelector('#fullDescription')?.value || '',
        ingredients: ingredients,
        instructions: instructions,
        time: form.querySelector('#time').value,
        difficulty: form.querySelector('#difficulty').value,
        category: form.querySelector('#category').value,
        servings: form.querySelector('#servings').value,
        image: form.querySelector('#imageUrl').value || getRandomRecipeImage(),
        tags: (form.querySelector('#tags')?.value || '').split(',').map(t => t.trim()).filter(t => t),
        notes: form.querySelector('#notes')?.value || '',
        nutrition: {
            calories: form.querySelector('#calories')?.value || '320',
            protein: form.querySelector('#protein')?.value || '15',
            carbs: form.querySelector('#carbs')?.value || '45',
            fat: form.querySelector('#fat')?.value || '12'
        },
        author: currentUser,
        createdAt: isEdit ? recipes.find(r => r.id === recipeId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        rating: isEdit ? recipes.find(r => r.id === recipeId)?.rating || '4.5' : '4.5',
        reviews: isEdit ? recipes.find(r => r.id === recipeId)?.reviews || 0 : 0
    };
    
    if (isEdit) {
        // Update existing recipe
        const index = recipes.findIndex(r => r.id === recipeId);
        if (index !== -1) {
            recipes[index] = recipeData;
        }
    } else {
        // Add new recipe
        recipes.unshift(recipeData);
    }
    
    saveRecipes();
    
    // Show success message
    showNotification(isEdit ? 'Рецепт обновлен!' : 'Рецепт успешно добавлен!', 'success');
    
    // Redirect to recipe detail page
    setTimeout(() => {
        window.location.href = `recipe-detail.html?id=${recipeId}`;
    }, 1500);
}

function getRandomRecipeImage() {
    const images = [
        'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1490818387583-1baba5e638af?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800&h=600&fit=crop'
    ];
    return images[Math.floor(Math.random() * images.length)];
}

// ===== FAVORITES SYSTEM =====
function setupFavoriteButtons() {
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-favorite')) {
            const button = e.target.closest('.btn-favorite');
            const recipeId = parseInt(button.dataset.id);
            toggleFavorite(recipeId);
            button.classList.toggle('active');
        }
    });
}

function toggleFavorite(recipeId) {
    const index = currentUser.favorites.indexOf(recipeId);
    if (index === -1) {
        currentUser.favorites.push(recipeId);
        showNotification('Добавлено в избранное', 'success');
    } else {
        currentUser.favorites.splice(index, 1);
        showNotification('Удалено из избранного', 'info');
    }
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
}

// ===== RECIPE ACTIONS =====
function viewRecipe(id) {
    window.location.href = `recipe-detail.html?id=${id}`;
}

function editRecipe(id) {
    window.location.href = `edit-recipe.html?id=${id}`;
}

function deleteRecipe(id) {
    if (confirm('Вы уверены, что хотите удалить этот рецепт?')) {
        recipes = recipes.filter(recipe => recipe.id !== id);
        saveRecipes();
        showNotification('Рецепт удален', 'success');
        
        if (window.location.pathname.includes('recipe-detail.html')) {
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } else {
            displayRecipes(currentPage);
        }
    }
}

function shareRecipe(id) {
    const recipe = recipes.find(r => r.id === id);
    if (!recipe) return;
    
    const url = `${window.location.origin}/recipe-detail.html?id=${id}`;
    const text = `Посмотрите этот рецепт: ${recipe.title}`;
    
    if (navigator.share) {
        navigator.share({
            title: recipe.title,
            text: recipe.description,
            url: url
        });
    } else {
        navigator.clipboard.writeText(`${text}\n${url}`)
            .then(() => showNotification('Ссылка скопирована в буфер обмена', 'success'))
            .catch(() => alert(`${text}\n${url}`));
    }
}

function printRecipe() {
    window.print();
}

// ===== NOTIFICATIONS =====
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 5000);
    
    // Close button
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    });
}

function initNotifications() {
    // Add notification styles
    const style = document.createElement('style');
    style.textContent = `
        .notification {
            position: fixed;
            top: 100px;
            right: 20px;
            background: white;
            padding: 16px 20px;
            border-radius: var(--radius-md);
            box-shadow: var(--shadow-lg);
            display: flex;
            align-items: center;
            gap: 12px;
            z-index: 2000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 350px;
        }
        
        .notification.show {
            transform: translateX(0);
        }
        
        .notification-success {
            border-left: 4px solid var(--success-color);
        }
        
        .notification-info {
            border-left: 4px solid var(--secondary-color);
        }
        
        .notification-warning {
            border-left: 4px solid var(--warning-color);
        }
        
        .notification-error {
            border-left: 4px solid var(--danger-color);
        }
        
        .notification-content {
            flex: 1;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .notification-content i {
            font-size: 1.2rem;
        }
        
        .notification-success i {
            color: var(--success-color);
        }
        
        .notification-info i {
            color: var(--secondary-color);
        }
        
        .notification-close {
            background: none;
            border: none;
            color: var(--gray-color);
            cursor: pointer;
            padding: 4px;
        }
    `;
    document.head.appendChild(style);
}

// ===== USER PROFILE =====
function initUserProfile() {
    const userAvatar = document.querySelector('.user-avatar img');
    if (userAvatar && currentUser.avatar) {
        userAvatar.src = currentUser.avatar;
    }
}

// ===== MOBILE MENU =====
function initMobileMenu() {
    const menuToggle = document.getElementById('menuToggle');
    const closeMenu = document.getElementById('closeMenu');
    const mobileMenu = document.getElementById('mobileMenu');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            mobileMenu.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    }
    
    if (closeMenu) {
        closeMenu.addEventListener('click', (e) => {
            e.stopPropagation();
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    }
    
    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
        if (mobileMenu.classList.contains('active') && 
            !mobileMenu.contains(e.target) && 
            !menuToggle.contains(e.target)) {
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
    
    // Close menu when clicking links
    const mobileLinks = mobileMenu.querySelectorAll('.mobile-menu__link');
    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    });
    
    // Close menu with Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
}

// ===== BACK TO TOP =====
function initBackToTop() {
    const backToTop = document.getElementById('backToTop');
    if (!backToTop) return;
    
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            backToTop.classList.add('visible');
        } else {
            backToTop.classList.remove('visible');
        }
    });
    
    backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ===== ANIMATIONS =====
function setupAnimations() {
    // Intersection Observer for fade-in animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    }, observerOptions);
    
    // Observe elements
    document.querySelectorAll('.recipe-card, .category-card, .stat-card').forEach(el => {
        observer.observe(el);
    });
}

// ===== DATA MANAGEMENT =====
function saveRecipes() {
    localStorage.setItem('recipes', JSON.stringify(recipes));
}

function loadSampleRecipes() {
    if (recipes.length === 0) {
        recipes = [
            {
                id: 1,
                title: "Паста Карбонара",
                description: "Классическая итальянская паста с хрустящим беконом и сливочным соусом",
                fullDescription: "Традиционный римский рецепт, который покорил весь мир своей простотой и изысканным вкусом. Идеальное сочетание бекона, сыра и яиц создает неповторимую кремовую текстуру.",
                ingredients: [
                    "400г спагетти",
                    "200г гуанчиале или панчетты",
                    "4 яичных желтка",
                    "100г пармезана",
                    "2 зубчика чеснока",
                    "Свежемолотый черный перец",
                    "Морская соль",
                    "Оливковое масло"
                ],
                instructions: [
                    "Нарежьте гуанчиале небольшими кубиками",
                    "Обжарьте на среднем огне до хрустящей корочки",
                    "Отварите спагетти в подсоленной воде al dente",
                    "Взбейте желтки с пармезаном и черным перцем",
                    "Смешайте горячие спагетти с беконом",
                    "Быстро добавьте яичную смесь, непрерывно помешивая",
                    "Подавайте немедленно с дополнительным пармезаном"
                ],
                time: "25 минут",
                difficulty: "Средняя",
                category: "Основные блюда",
                servings: "4",
                image: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800&h=600&fit=crop",
                tags: ["итальянская", "паста", "быстро", "ужин"],
                notes: "Не используйте сливки — настоящая карбонара готовится только с яйцами и сыром. Подавайте сразу после приготовления.",
                nutrition: {
                    calories: "450",
                    protein: "18",
                    carbs: "55",
                    fat: "22"
                },
                author: {
                    name: "Мария Иванова",
                    avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop"
                },
                createdAt: "2024-01-15T10:30:00Z",
                rating: "4.8",
                reviews: 127
            },
            {
                id: 2,
                title: "Авокадо-тост с яйцом пашот",
                description: "Идеальный полезный завтрак для энергичного начала дня",
                fullDescription: "Сочетание кремового авокадо, нежного яйца пашот и хрустящего цельнозернового хлеба. Богат полезными жирами и белками.",
                ingredients: [
                    "2 ломтика цельнозернового хлеба",
                    "1 спелый авокадо",
                    "2 яйца",
                    "Сок половины лимона",
                    "Щепотка красного перца",
                    "Морская соль",
                    "Свежая зелень для подачи",
                    "Оливковое масло"
                ],
                instructions: [
                    "Подрумяньте хлеб в тостере или на сковороде",
                    "Разомните авокадо вилкой, добавьте лимонный сок и соль",
                    "Намажьте авокадо на тосты",
                    "Приготовьте яйца пашот в кипящей воде с уксусом",
                    "Аккуратно выложите яйца на тосты",
                    "Посыпьте красным перцем и украсьте зеленью",
                    "Сбрызните оливковым маслом"
                ],
                time: "15 минут",
                difficulty: "Легкая",
                category: "Завтрак",
                servings: "2",
                image: "https://images.unsplash.com/photo-1525351484163-7529414344d8?w=800&h=600&fit=crop",
                tags: ["завтрак", "здоровое", "быстро", "авокадо"],
                notes: "Для идеального яйца пашот используйте свежие яйца и создавайте воронку в кипящей воде.",
                nutrition: {
                    calories: "320",
                    protein: "15",
                    carbs: "25",
                    fat: "18"
                },
                author: {
                    name: "Алексей Петров",
                    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
                },
                createdAt: "2024-01-20T08:15:00Z",
                rating: "4.6",
                reviews: 89
            }
        ];
        saveRecipes();
    }
}

// ===== UTILITY FUNCTIONS =====
function showError(message) {
    const container = document.getElementById('recipe-detail-container') || 
                     document.getElementById('recipesContainer');
    if (container) {
        container.innerHTML = `
            <div class="error-state" style="text-align: center; padding: 60px;">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: var(--danger-color); margin-bottom: 20px;"></i>
                <h3 style="color: var(--dark-color); margin-bottom: 10px;">${message}</h3>
                <p style="color: var(--gray-color); margin-bottom: 20px;">Попробуйте вернуться на главную страницу</p>
                <a href="index.html" class="btn btn-primary">
                    <i class="fas fa-home"></i> На главную
                </a>
            </div>
        `;
    }
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===== PROFILE FUNCTIONS =====
function viewProfile() {
    window.location.href = 'profile.html';
}

// Make avatar clickable
document.addEventListener('DOMContentLoaded', function() {
    // Make avatar clickable
    const userAvatar = document.querySelector('.user-avatar:not(a)');
    if (userAvatar) {
        userAvatar.style.cursor = 'pointer';
        userAvatar.addEventListener('click', viewProfile);
    }
    
    // Also make avatar inside .user-menu clickable
    const userMenuAvatar = document.querySelector('.user-menu .user-avatar');
    if (userMenuAvatar && !userMenuAvatar.onclick) {
        userMenuAvatar.addEventListener('click', viewProfile);
    }
});
// ===== ENHANCED SEARCH FUNCTIONALITY =====
let isSearchActive = false;
let searchResults = [];
let currentSearchFilters = {
    category: 'all',
    difficulty: 'all',
    time: 'all'
};

function filterRecipes() {
    const searchTerm = document.getElementById('mainSearch')?.value.toLowerCase() || '';
    const activeFilter = document.querySelector('.filter-btn.active')?.textContent || 'Все';
    
    const filtered = recipes.filter(recipe => {
        const matchesSearch = searchTerm === '' || 
            recipe.title.toLowerCase().includes(searchTerm) ||
            recipe.description.toLowerCase().includes(searchTerm) ||
            recipe.ingredients.some(ing => ing.toLowerCase().includes(searchTerm)) ||
            recipe.tags?.some(tag => tag.toLowerCase().includes(searchTerm));
        
        let matchesFilter = true;
        if (activeFilter === 'Сегодня') {
            const today = new Date().toDateString();
            const recipeDate = new Date(recipe.createdAt).toDateString();
            matchesFilter = today === recipeDate;
        } else if (activeFilter === 'Неделя') {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            matchesFilter = new Date(recipe.createdAt) >= weekAgo;
        } else if (activeFilter === 'Месяц') {
            const monthAgo = new Date();
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            matchesFilter = new Date(recipe.createdAt) >= monthAgo;
        }
        
        return matchesSearch && matchesFilter;
    });
    
    searchResults = filtered;
    isSearchActive = searchTerm !== '';
    
    updateSearchResultsUI(filtered, searchTerm);
    
    // Store search state
    if (isSearchActive) {
        document.body.classList.add('search-active');
    } else {
        document.body.classList.remove('search-active');
    }
}

function updateSearchResultsUI(recipes, searchTerm = '') {
    const container = document.getElementById('recipesContainer');
    const sectionHeader = document.querySelector('.featured-recipes .section-header');
    
    if (!container) return;
    
    if (isSearchActive && searchTerm) {
        // Hide original section header and show search results header
        if (sectionHeader) {
            sectionHeader.classList.add('hidden');
        }
        
        // Create or update search results header
        let searchHeader = document.querySelector('.search-results-header');
        if (!searchHeader) {
            searchHeader = document.createElement('div');
            searchHeader.className = 'search-results-header';
            searchHeader.innerHTML = `
                <div>
                    <h2 class="section-title">Результаты поиска</h2>
                    <div class="results-count">Найдено ${recipes.length} рецептов по запросу: "${searchTerm}"</div>
                </div>
                <div class="search-filters">
                    <div class="search-filter-group">
                        <label class="search-filter-label">Категория:</label>
                        <select class="search-filter-select" id="searchCategory">
                            <option value="all">Все категории</option>
                            <option value="Завтрак">Завтрак</option>
                            <option value="Обед">Обед</option>
                            <option value="Ужин">Ужин</option>
                            <option value="Десерт">Десерт</option>
                            <option value="Выпечка">Выпечка</option>
                            <option value="Здоровое питание">Здоровое питание</option>
                            <option value="Основные блюда">Основные блюда</option>
                        </select>
                    </div>
                    <div class="search-filter-group">
                        <label class="search-filter-label">Сложность:</label>
                        <select class="search-filter-select" id="searchDifficulty">
                            <option value="all">Любая</option>
                            <option value="Легкая">Легкая</option>
                            <option value="Средняя">Средняя</option>
                            <option value="Сложная">Сложная</option>
                        </select>
                    </div>
                    <button class="clear-search" onclick="clearSearch()">
                        <i class="fas fa-times"></i> Очистить поиск
                    </button>
                </div>
            `;
            container.parentNode.insertBefore(searchHeader, container);
            
            // Add event listeners to filter selects
            document.getElementById('searchCategory').addEventListener('change', filterSearchResults);
            document.getElementById('searchDifficulty').addEventListener('change', filterSearchResults);
        } else {
            searchHeader.querySelector('.results-count').textContent = 
                `Найдено ${recipes.length} рецептов по запросу: "${searchTerm}"`;
        }
        
        // Apply additional filters
        let filteredResults = [...recipes];
        const categoryFilter = document.getElementById('searchCategory')?.value || 'all';
        const difficultyFilter = document.getElementById('searchDifficulty')?.value || 'all';
        
        if (categoryFilter !== 'all') {
            filteredResults = filteredResults.filter(recipe => recipe.category === categoryFilter);
        }
        
        if (difficultyFilter !== 'all') {
            filteredResults = filteredResults.filter(recipe => recipe.difficulty === difficultyFilter);
        }
        
        // Display filtered results
        displayFilteredResults(filteredResults);
        
    } else {
        // Show original section header
        if (sectionHeader) {
            sectionHeader.classList.remove('hidden');
        }
        
        // Remove search results header
        const searchHeader = document.querySelector('.search-results-header');
        if (searchHeader) {
            searchHeader.remove();
        }
        
        // Display regular recipes
        container.innerHTML = '';
        recipes.slice(0, recipesPerPage).forEach(recipe => {
            const recipeCard = createRecipeCard(recipe);
            container.appendChild(recipeCard);
        });
        
        currentPage = 1;
        updateLoadMoreButton(recipes.length);
    }
}

function displayFilteredResults(filteredResults) {
    const container = document.getElementById('recipesContainer');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (filteredResults.length === 0) {
        container.innerHTML = `
            <div class="no-results" style="grid-column: 1 / -1; text-align: center; padding: 60px;">
                <i class="fas fa-search" style="font-size: 3rem; color: var(--light-gray); margin-bottom: 20px;"></i>
                <h3 style="color: var(--dark-color); margin-bottom: 10px;">Ничего не найдено</h3>
                <p style="color: var(--gray-color); margin-bottom: 20px;">Попробуйте изменить параметры поиска или фильтры</p>
                <button class="btn btn-outline" onclick="clearSearch()">
                    <i class="fas fa-times"></i> Очистить поиск
                </button>
            </div>
        `;
    } else {
        filteredResults.forEach(recipe => {
            const recipeCard = createRecipeCard(recipe);
            container.appendChild(recipeCard);
        });
    }
    
    // Hide load more button for search results
    const loadMoreBtn = document.getElementById('loadMore');
    if (loadMoreBtn) {
        loadMoreBtn.style.display = 'none';
    }
}

function filterSearchResults() {
    if (!isSearchActive) return;
    
    const categoryFilter = document.getElementById('searchCategory')?.value || 'all';
    const difficultyFilter = document.getElementById('searchDifficulty')?.value || 'all';
    
    let filteredResults = [...searchResults];
    
    if (categoryFilter !== 'all') {
        filteredResults = filteredResults.filter(recipe => recipe.category === categoryFilter);
    }
    
    if (difficultyFilter !== 'all') {
        filteredResults = filteredResults.filter(recipe => recipe.difficulty === difficultyFilter);
    }
    
    displayFilteredResults(filteredResults);
}

function clearSearch() {
    const searchInput = document.getElementById('mainSearch');
    if (searchInput) {
        searchInput.value = '';
    }
    
    isSearchActive = false;
    document.body.classList.remove('search-active');
    
    // Reset filters
    const categorySelect = document.getElementById('searchCategory');
    const difficultySelect = document.getElementById('searchDifficulty');
    if (categorySelect) categorySelect.value = 'all';
    if (difficultySelect) difficultySelect.value = 'all';
    
    // Reset section header
    const sectionHeader = document.querySelector('.featured-recipes .section-header');
    if (sectionHeader) {
        sectionHeader.classList.remove('hidden');
    }
    
    // Remove search results header
    const searchHeader = document.querySelector('.search-results-header');
    if (searchHeader) {
        searchHeader.remove();
    }
    
    // Display all recipes
    displayRecipes(1);
    
    // Reset filter buttons
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => btn.classList.remove('active'));
    if (filterBtns[0]) {
        filterBtns[0].classList.add('active');
    }
}

// Update the setupSearch function
function setupSearch() {
    const searchInput = document.getElementById('mainSearch');
    if (!searchInput) return;
    
    let searchTimeout;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            filterRecipes();
        }, 300);
    });
    
    const searchBtn = document.querySelector('.search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', filterRecipes);
    }
    
    // Add Enter key support
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            filterRecipes();
        }
    });
}

// Add CSS for search active state
const searchStyles = document.createElement('style');
searchStyles.textContent = `
    .search-active .featured-recipes .section-header,
    .search-active .featured-recipes .section-controls,
    .search-active .featured-recipes .view-more {
        display: none !important;
    }
    
    .search-active .featured-recipes .search-results-header {
        display: flex !important;
    }
    
    .hidden {
        display: none !important;
    }
`;
document.head.appendChild(searchStyles);
// Export for global access
window.viewRecipe = viewRecipe;
window.editRecipe = editRecipe;
window.deleteRecipe = deleteRecipe;
window.shareRecipe = shareRecipe;
window.printRecipe = printRecipe;
window.toggleFavorite = toggleFavorite;
window.viewProfile = viewProfile;