
const $ = el => document.querySelector(el);
const $$ = el => document.querySelectorAll(el);

const ui = {
  form: $('#search-form'),
  input: $('#search-input'),
  resultsGrid: $('#results-grid'),
  status: $('#status'),
  modal: $('#modal'),
  categorySelect: $('#category-select'),
  areaSelect: $('#area-select'),
  applyFiltersBtn: $('#apply-filters'),
  clearFiltersBtn: $('#clear-filters'),
  modalClose: $('#modal-close'),
  mealDetail: $('#meal-detail'),
  randomBtn: $('#random-btn'),
  favList: $('#favorites-list'),
  themeToggle: $('#theme-toggle'),
}

const THEME_KEY = 'rf-theme';

const LS_FAV = 'rf-favorites-v1';

function setStatus(text){
  ui.status.textContent = text;
}

const API_BASE = 'https://www.themealdb.com/api/json/v1/1';


async function api(path, params = {}){
  const url = new URL(API_BASE + path);
  Object.entries(params).forEach(([k,v]) => { if(v != null && v !== '') url.searchParams.set(k, v); });
  const res = await fetch(url);
  if(!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function searchMealsAPI(query){
  const data = await api('/search.php', { s: query });
  return data.meals || [];
}

async function listCategories(){
  const data = await api('/list.php', { c: 'list' });
  return (data.meals || []).map(i=>i.strCategory).filter(Boolean);
}

async function listAreas(){
  const data = await api('/list.php', { a: 'list' });
  return (data.meals || []).map(i=>i.strArea).filter(Boolean);
}

async function lookupMealAPI(id){
  const data = await api('/lookup.php', { i: id });
  return (data.meals && data.meals[0]) || null;
}

async function randomMealAPI(){
  const data = await api('/random.php');
  return (data.meals && data.meals[0]) || null;
}

function loadFavorites(){
  try{
    const raw = localStorage.getItem(LS_FAV);
    return raw ? JSON.parse(raw) : [];
  }catch(e){
    console.warn('Failed to read favorites', e);
    return [];
  }
}

function saveFavorites(list){
  localStorage.setItem(LS_FAV, JSON.stringify(list));
}

function renderFavorites(){
  const list = loadFavorites();
  ui.favList.innerHTML = '';
  if(list.length === 0){
    ui.favList.innerHTML = '<p class="muted">No favorites yet — save a recipe to see it here.</p>';
    return;
  }
  list.forEach(m => {
    const li = document.createElement('li');
    li.className = 'fav-item';
    li.innerHTML = `<img src="${m.strMealThumb}" alt="${m.strMeal}"/><div><strong>${m.strMeal}</strong><div class='muted'>${m.strArea || ''}</div></div>`;
    li.addEventListener('click', ()=> showMealDetail(m.idMeal));
    // add remove button
    const btn = document.createElement('button');
    btn.className = 'icon-btn';
    btn.textContent = '✖';
    btn.title = 'Remove favorite';
    btn.addEventListener('click', e=>{
      e.stopPropagation();
      const remain = loadFavorites().filter(x=>x.idMeal !== m.idMeal);
      saveFavorites(remain);
      renderFavorites();
      // also update results grid visuals
      refreshResultsFavoritedState();
    });
    li.appendChild(btn);
    ui.favList.appendChild(li);
  });
}

function createCard(meal){
  const el = document.createElement('article');
  el.className = 'card';
  el.innerHTML = `
    <img src="${meal.strMealThumb}" alt="${meal.strMeal}" />
    <div class="card-body">
      <div>
        <div class="card-title">${meal.strMeal}</div>
        <div class="card-meta muted">${meal.strArea || ''} • ${meal.strCategory || ''}</div>
      </div>
      <div class="card-actions">
        <button class="icon-btn fav-btn" title="Save favorite">❤</button>
        <button class="icon-btn detail-btn" title="View details">🔍</button>
      </div>
    </div>
  `;

  el.querySelector('.detail-btn').addEventListener('click', ()=> showMealDetail(meal.idMeal));
  const favBtn = el.querySelector('.fav-btn');
  favBtn.addEventListener('click', ()=> toggleFavorite(meal, el));
  // initial favorited state
  if(isFavorite(meal.idMeal)){
    el.classList.add('favorited');
    favBtn.textContent = '♥';
    favBtn.setAttribute('aria-pressed','true');
    favBtn.setAttribute('aria-label','Remove favorite');
    } else {
    favBtn.setAttribute('aria-pressed','false');
      favBtn.setAttribute('aria-label','Save favorite');
  }

  return el;
}

function renderResults(meals){
  ui.resultsGrid.innerHTML = '';
  if(!meals || meals.length === 0){
    setStatus('No recipes found — try a different keyword.');
    return;
  }
  setStatus(`Showing ${meals.length} result${meals.length>1?'s':''}`);
  meals.forEach(m => ui.resultsGrid.appendChild(createCard(m)));
}

function toggleFavorite(meal, cardEl){
  const list = loadFavorites();
  const exists = list.find(m => m.idMeal === meal.idMeal);
  if(exists){
    const next = list.filter(m => m.idMeal !== meal.idMeal);
    saveFavorites(next);
    renderFavorites();
    cardEl.classList.remove('favorited');
    const btn = cardEl.querySelector('.fav-btn'); if(btn){ btn.textContent = '❤'; btn.setAttribute('aria-pressed','false'); btn.setAttribute('aria-label','Save favorite'); }
    return;
  }
  list.unshift(meal);
  saveFavorites(list);
  renderFavorites();
  cardEl.classList.add('favorited');
  const btn = cardEl.querySelector('.fav-btn'); if(btn){ btn.textContent = '♥'; btn.setAttribute('aria-pressed','true'); btn.setAttribute('aria-label','Remove favorite'); }
}

function isFavorite(id){
  return loadFavorites().some(m => m.idMeal === id);
}

function refreshResultsFavoritedState(){
  // update current results grid buttons to match favorites
  document.querySelectorAll('.card').forEach(card => {
    const btn = card.querySelector('.fav-btn');
    // card's detail button uses showMealDetail which references id on closure — read title instead
    const title = card.querySelector('.card-title')?.textContent;
    // find matching favorite by title (best-effort)
    if(!title) return;
    const f = loadFavorites().find(x=>x.strMeal === title);
    if(f){
      card.classList.add('favorited');
      if(btn) btn.textContent = '♥';
    } else {
      card.classList.remove('favorited');
      if(btn) btn.textContent = '❤';
    }
  });
}

async function showMealDetail(id){
  try{
    setStatus('Loading recipe details...');
    const meal = await lookupMealAPI(id);
    if(!meal) return setStatus('Recipe not found.');

    const ingredients = [];
    for(let i=1;i<=20;i++){
      const ing = meal[`strIngredient${i}`];
      const measure = meal[`strMeasure${i}`];
      if(ing && ing.trim()) ingredients.push(`${measure || ''} ${ing}`.trim());
    }

    const html = `
      <div class='meal-hero'>
        <img src='${meal.strMealThumb}' alt='${meal.strMeal}' />
        <div class='meal-info'>
          <h2>${meal.strMeal}</h2>
          <div class='muted'>${meal.strCategory || ''} • ${meal.strArea || ''}</div>
          <div class='ingredients'>${ingredients.map(i=>`<div>${i}</div>`).join('')}</div>
        </div>
      </div>
      <hr />
      <div class='instructions'>${meal.strInstructions ? `<h4>Instructions</h4><p>${meal.strInstructions.replace(/\r?\n/g, '<br/>')}</p>` : ''}</div>
      ${meal.strYoutube ? `<p>Video: <a href='${meal.strYoutube}' target='_blank' rel='noopener'>Watch on YouTube</a></p>` : ''}
      `;

    // add favorite button in modal header
    const favAction = isFavorite(meal.idMeal) ? 'Remove favorite' : 'Save to favorites';
    const favBtnHtml = `<button id='modal-fav' class='btn' style='margin-left:6px'>${favAction}</button>`;
    openModal(favBtnHtml + html);
    // wire modal fav
    setTimeout(()=>{
      const modalFav = document.getElementById('modal-fav');
      if(modalFav){
        modalFav.setAttribute('aria-pressed', isFavorite(meal.idMeal) ? 'true' : 'false');
        modalFav.setAttribute('aria-label', isFavorite(meal.idMeal) ? 'Remove favorite' : 'Save to favorites');
        modalFav.addEventListener('click', ()=>{
        const mini = { idMeal: meal.idMeal, strMeal: meal.strMeal, strMealThumb: meal.strMealThumb, strArea: meal.strArea };
        // toggle
        if(isFavorite(meal.idMeal)){
          saveFavorites(loadFavorites().filter(x=>x.idMeal!==meal.idMeal));
        } else {
          const list = loadFavorites(); list.unshift(mini); saveFavorites(list);
        }
        renderFavorites();
        refreshResultsFavoritedState();
        // update label and aria state
        modalFav.textContent = isFavorite(meal.idMeal) ? 'Remove favorite' : 'Save to favorites';
        modalFav.setAttribute('aria-pressed', isFavorite(meal.idMeal) ? 'true' : 'false');
        modalFav.setAttribute('aria-label', isFavorite(meal.idMeal) ? 'Remove favorite' : 'Save to favorites');
      });
      }
    },10);
    setStatus('');
  }catch(err){
    console.error(err);
    setStatus('Failed to load recipe details.');
  }
}

function openModal(html){
  ui.mealDetail.innerHTML = html;
  ui.modal.classList.remove('hidden');
  ui.modal.setAttribute('aria-hidden','false');
  // focus the panel for keyboard scrolling and accessibility
  const panel = ui.modal.querySelector('.modal-panel');
  if(panel) panel.focus();
}

function closeModal(){
  ui.modal.classList.add('hidden');
  ui.modal.setAttribute('aria-hidden','true');
}

function attachListeners(){
  ui.form.addEventListener('submit', async e => {
    e.preventDefault();
    const q = ui.input.value.trim();
    if(!q) return setStatus('Please enter a search term.');
    try{
      // run search + respect selected filters
      await applyFilters();
    }catch(err){
      console.error(err);
      setStatus('Search failed. Check your connection and try again.');
    }
  });

  ui.modalClose.addEventListener('click', closeModal);
  ui.modal.querySelector('#modal-backdrop').addEventListener('click', closeModal);
  ui.randomBtn.addEventListener('click', async ()=> {
    try{
      setStatus('Fetching a random recipe...');
      const meal = await randomMealAPI();
      if(meal) showMealDetail(meal.idMeal);
    }catch(err){
      console.error(err);
      setStatus('Failed to fetch a random recipe.');
    }
  });

  // filters
  if(ui.applyFiltersBtn) ui.applyFiltersBtn.addEventListener('click', async e=>{
    e.preventDefault();
    await applyFilters();
  });
  if(ui.clearFiltersBtn) ui.clearFiltersBtn.addEventListener('click', e=>{
    e.preventDefault();
    if(ui.categorySelect) ui.categorySelect.value = '';
    if(ui.areaSelect) ui.areaSelect.value = '';
    // re-run last search if any
    ui.input.value ? ui.form.dispatchEvent(new Event('submit')) : (ui.resultsGrid.innerHTML = '', setStatus('Filters cleared.'));
  });

  // theme toggle
  if(ui.themeToggle) ui.themeToggle.addEventListener('click', toggleTheme);
}

async function lookupMealsByIds(ids){
  const limited = ids.slice(0, 24); // keep API calls reasonable
  const promises = limited.map(id => lookupMealAPI(id));
  return Promise.all(promises);
}

async function applyFilters(){
  const category = ui.categorySelect?.value || '';
  const area = ui.areaSelect?.value || '';
  const q = ui.input.value.trim();

  // if there's a search term, use search API then filter client-side (search returns full meals)
  if(q){
    setStatus('Searching and applying filters...');
    const meals = await searchMealsAPI(q);
    const filtered = meals.filter(m => {
      if(category && m.strCategory !== category) return false;
      if(area && m.strArea !== area) return false;
      return true;
    });
    renderResults(filtered);
    if(filtered.length === 0) setStatus('No recipes match your search + filters.');
    return;
  }

  // no search term — fetch via filter endpoints
  if(!category && !area){
    setStatus('No filters selected — enter a search or choose filters.');
    return;
  }

  try{
    setStatus('Loading recipes for selected filters...');

    // both selected -> intersect id sets
    if(category && area){
      const [catData, areaData] = await Promise.all([
        api('/filter.php', { c: category }),
        api('/filter.php', { a: area })
      ]);
      const catIds = (catData.meals || []).map(x=>x.idMeal);
      const areaIds = (areaData.meals || []).map(x=>x.idMeal);
      const intersection = catIds.filter(id => areaIds.includes(id));
      if(intersection.length === 0){
        ui.resultsGrid.innerHTML = '';
        setStatus('No recipes match both selected category and area.');
        return;
      }
      const meals = (await lookupMealsByIds(intersection)).filter(Boolean);
      renderResults(meals);
      return;
    }

    // only category
    if(category){
      const data = await api('/filter.php', { c: category });
      const ids = (data.meals || []).map(x=>x.idMeal);
      const meals = (await lookupMealsByIds(ids)).filter(Boolean);
      renderResults(meals);
      return;
    }

    // only area
    if(area){
      const data = await api('/filter.php', { a: area });
      const ids = (data.meals || []).map(x=>x.idMeal);
      const meals = (await lookupMealsByIds(ids)).filter(Boolean);
      renderResults(meals);
      return;
    }

  }catch(err){
    console.error('applyFilters error', err);
    setStatus('Failed to apply filters — please try again.');
  }
}

function init(){
  renderFavorites();
  attachListeners();
  // populate category/area lists
  populateFilterLists().catch(err=>console.warn('Failed to populate filter lists', err));
  // apply saved theme (warm by default)
  const saved = localStorage.getItem(THEME_KEY) || 'warm';
  applyTheme(saved);
}

function applyTheme(name){
  const root = document.documentElement;
  if(name === 'light') root.classList.add('theme-light'); else root.classList.remove('theme-light');
  localStorage.setItem(THEME_KEY, name);
  // update toggle UI text/aria
  const btn = ui.themeToggle;
  if(!btn) return;
  const pressed = name === 'light';
  btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  btn.textContent = pressed ? 'Warm theme' : 'Light theme';
}

function toggleTheme(){
  const isLight = document.documentElement.classList.contains('theme-light');
  applyTheme(isLight ? 'warm' : 'light');
}

async function populateFilterLists(){
  try{
    setStatus('Loading filters...');
    const [cats, areas] = await Promise.all([listCategories(), listAreas()]);
    if(ui.categorySelect){
      cats.forEach(c=>{
        const opt = document.createElement('option'); opt.value = c; opt.textContent = c; ui.categorySelect.appendChild(opt);
      });
    }
    if(ui.areaSelect){
      areas.forEach(a=>{
        const opt = document.createElement('option'); opt.value = a; opt.textContent = a; ui.areaSelect.appendChild(opt);
      });
    }
    setStatus('');
  }catch(err){
    console.error('populateFilterLists',err);
    setStatus('Unable to load filters');
  }
}

document.addEventListener('DOMContentLoaded', init);
