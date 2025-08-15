// Global state
let allWatchlistMovies = [];
let currentSearchQuery = '';

// DOM elements
let movieList, emptyState, searchInput, searchBtn;

// Initialize app on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    injectSearchBarIfMissing();
    loadWatchlist();
});

// Get DOM elements
function initializeElements() {
    movieList = document.getElementById('movie-list');
    emptyState = document.querySelector('.empty-state');
    
    // Try to get search elements, but they might not exist yet
    searchInput = document.getElementById('search-input');
    searchBtn = document.getElementById('search-btn');
}

// Inject search bar if missing from HTML
function injectSearchBarIfMissing() {
    if (!document.querySelector('.search-bar')) {
        const header = document.querySelector('header');
        const searchBarHTML = `
            <div class="search-bar">
                <i class="fa fa-search"></i>
                <input type="text" placeholder="Search your watchlist" name="search" id="search-input">
                <button type="submit" id="search-btn">Search</button>
            </div>
        `;
        header.insertAdjacentHTML('afterend', searchBarHTML);
        
        // Re-get the elements after injection
        searchInput = document.getElementById('search-input');
        searchBtn = document.getElementById('search-btn');
    }
    
    // Wire up search functionality
    if (searchBtn) {
        searchBtn.addEventListener('click', handleSearch);
    }
    if (searchInput) {
        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                handleSearch();
            }
        });
    }
}

// Handle search functionality
function handleSearch() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    currentSearchQuery = query;
    
    if (query === '') {
        // Show all movies if search is empty
        displayWatchlist(allWatchlistMovies);
    } else {
        // Filter movies by title
        const filteredMovies = allWatchlistMovies.filter(movie => 
            movie.Title.toLowerCase().includes(query)
        );
        
        if (filteredMovies.length === 0) {
            showNoResultsState();
        } else {
            displayWatchlist(filteredMovies);
        }
    }
}

// Load watchlist from localStorage
function loadWatchlist() {
    allWatchlistMovies = getWatchlist();
    
    if (allWatchlistMovies.length === 0) {
        showEmptyState();
    } else {
        displayWatchlist(allWatchlistMovies);
    }
}

// Display watchlist movies
function displayWatchlist(movies) {
    if (!movieList) return;
    
    emptyState.classList.add('hide');
    emptyState.classList.remove('visible');
    
    movieList.innerHTML = movies.map(movie => createWatchlistMovieHTML(movie)).join('');
    movieList.style.display = 'block';
    
    // Add event listeners to remove buttons
    addRemoveEventListeners();
}

// Create HTML for watchlist movie
function createWatchlistMovieHTML(movie) {
    // Determine content type and time info
    const isMovie = movie.Type === 'movie';
    const isSeries = movie.Type === 'series';
    
    let contentType = 'movie';
    let timeInfo = movie.Runtime !== 'N/A' ? movie.Runtime : 'N/A';
    
    if (isSeries) {
        contentType = 'series';
        // For series, show total seasons if available
        if (movie.totalSeasons && movie.totalSeasons !== 'N/A') {
            timeInfo = `${movie.totalSeasons} season${movie.totalSeasons !== '1' ? 's' : ''}`;
        } else {
            timeInfo = 'Series';
        }
    }
    
    return `
        <div class="movie-card">
            <img src="${movie.Poster !== 'N/A' ? movie.Poster : 'placeholder.jpg'}" alt="${movie.Title}" class="movie-poster">
            <div class="movie-info">
                <div class="movie-header">
                    <h3 class="movie-title">${movie.Title}</h3>
                    <span class="movie-rating">⭐ ${movie.imdbRating !== 'N/A' ? movie.imdbRating : 'N/A'}</span>
                </div>
                <div class="movie-details">
                    <span class="content-type">${contentType}</span>
                    <span class="time-info">${timeInfo}</span>
                    <span class="genre">${movie.Genre !== 'N/A' ? movie.Genre.split(',')[0] : 'N/A'}</span>
                    <button class="remove-btn" data-movie-id="${movie.imdbID}">
                        ✓ Remove
                    </button>
                </div>
                <div class="plot-container">
                    <p class="movie-plot">${movie.Plot !== 'N/A' ? movie.Plot : 'No plot available.'}</p>
                </div>
            </div>
        </div>
    `;
}

// Add event listeners to remove buttons
function addRemoveEventListeners() {
    const removeBtns = document.querySelectorAll('.remove-btn');
    removeBtns.forEach(btn => {
        btn.addEventListener('click', handleRemoveFromWatchlist);
    });
}

// Handle removing from watchlist
function handleRemoveFromWatchlist(e) {
    const movieId = e.target.dataset.movieId;
    removeFromWatchlist(movieId);
    
    // Reload the watchlist to update the display
    loadWatchlist();
    
    // If we were searching, re-apply the search
    if (currentSearchQuery) {
        setTimeout(() => handleSearch(), 10);
    }
}

// Show empty state
function showEmptyState() {
    if (!movieList || !emptyState) return;
    
    movieList.style.display = 'none';
    emptyState.classList.remove('hide');
    emptyState.classList.add('visible');
}

// Show no search results state
function showNoResultsState() {
    if (!movieList) return;
    
    movieList.innerHTML = `
        <div class="empty-state visible">
            <h2>No movies found matching "${currentSearchQuery}"</h2>
            <p>Try a different search term or clear the search to see all movies.</p>
        </div>
    `;
    movieList.style.display = 'block';
}

// Local storage functions (shared with index.js)
function getWatchlist() {
    try {
        const watchlist = localStorage.getItem('movieWatchlist');
        return watchlist ? JSON.parse(watchlist) : [];
    } catch (e) {
        console.error('Error loading watchlist:', e);
        return [];
    }
}

function removeFromWatchlist(movieId) {
    try {
        const watchlist = getWatchlist();
        const updatedWatchlist = watchlist.filter(movie => movie.imdbID !== movieId);
        localStorage.setItem('movieWatchlist', JSON.stringify(updatedWatchlist));
        
        // Update global state
        allWatchlistMovies = updatedWatchlist;
    } catch (e) {
        console.error('Error removing from watchlist:', e);
    }
}