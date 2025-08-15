const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const movieList = document.getElementById('movie-list');
const emptyState = document.querySelector('.empty-state');
const failedSearch = document.querySelector('.failed-search');

// OMDb API key
const API_KEY = 'Your API Key Here';

// Event listeners
searchBtn.addEventListener('click', handleSearch);
searchInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

// Handle search functionality
async function handleSearch() {
    const searchTerm = searchInput.value.trim();
    if (!searchTerm) return;

    try {
        showLoading();
        const results = await searchMovies(searchTerm);
        if (results.length === 0) {
            showFailedSearch();
        } else {
            displayMovies(results);
        }
    } catch (error) {
        showFailedSearch();
        console.error('Search failed:', error);
    }
}

// Search movies, series, and episodes using OMDb API
async function searchMovies(searchTerm) {
    console.log('Searching for:', searchTerm); // Debug log
    
    let allResults = [];
    
    // Search all types and combine results
    const types = ['movie', 'series', 'episode'];
    
    for (const type of types) {
        try {
            const response = await fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&s=${searchTerm}&type=${type}`);
            const data = await response.json();
            
            if (data.Response === 'True' && data.Search) {
                allResults = allResults.concat(data.Search.slice(0, 2)); // 2 of each type
            }
        } catch (error) {
            console.error(`Error searching ${type}:`, error);
        }
    }
    
    if (allResults.length === 0) {
        throw new Error('No results found');
    }
    
    // Get detailed info for each result
    const detailedResults = await Promise.all(
        allResults.map(async (item) => {
            const detailResponse = await fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&i=${item.imdbID}`);
            return await detailResponse.json();
        })
    );
    
    return detailedResults;
}

// Display movies in the UI
function displayMovies(movies) {
    hideAllStates();
    
    movieList.innerHTML = movies.map(movie => createMovieHTML(movie)).join('');
    movieList.style.display = 'block';
    
    // Add event listeners to watchlist buttons
    addWatchlistEventListeners();
}

// Create HTML for a single content item (movie, series, or episode)
function createMovieHTML(item) {
    const isInWatchlist = checkIfInWatchlist(item.imdbID);
    
    // Determine content type and display info
    let contentType, timeInfo;
    
    if (item.Type === 'movie') {
        contentType = 'Movie';
        timeInfo = item.Runtime !== 'N/A' ? item.Runtime : 'N/A';
    } else if (item.Type === 'series') {
        contentType = 'Series';
        timeInfo = item.totalSeasons && item.totalSeasons !== 'N/A' 
                  ? `${item.totalSeasons} season${item.totalSeasons > 1 ? 's' : ''}`
                  : 'Series';
    } else if (item.Type === 'episode') {
        contentType = 'Episode';
        timeInfo = item.Runtime !== 'N/A' ? item.Runtime : 'N/A';
    } else {
        contentType = item.Type || 'Content';
        timeInfo = item.Runtime !== 'N/A' ? item.Runtime : 'N/A';
    }
    
    const plot = item.Plot !== 'N/A' ? item.Plot : 'No plot available.';
    const isLongPlot = plot.length > 150;
    const shortPlot = isLongPlot ? plot.substring(0, 150) + '...' : plot;
    
    return `
        <div class="movie-card">
            <img src="${item.Poster !== 'N/A' ? item.Poster : 'placeholder.jpg'}" alt="${item.Title}" class="movie-poster">
            <div class="movie-info">
                <div class="movie-header">
                    <h3 class="movie-title">${item.Title}</h3>
                    <span class="movie-rating">⭐ ${item.imdbRating !== 'N/A' ? item.imdbRating : 'N/A'}</span>
                </div>
                <div class="movie-details">
                    <span class="content-type">${contentType}</span>
                    <span class="time-info">${timeInfo}</span>
                    <span class="genre">${item.Genre !== 'N/A' ? item.Genre.split(',')[0] : 'N/A'}</span>
                    <button class="watchlist-btn ${isInWatchlist ? 'in-watchlist' : ''}" data-movie-id="${item.imdbID}">
                        ${isInWatchlist ? '✓ Watchlist' : '+ Watchlist'}
                    </button>
                </div>
                <div class="plot-container">
                    <p class="movie-plot short-plot">${shortPlot}</p>
                    ${isLongPlot ? `
                        <p class="movie-plot full-plot" style="display: none;">${plot}</p>
                        <button class="read-more-btn" onclick="togglePlot(this)">Read more</button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

// Add event listeners to watchlist buttons
function addWatchlistEventListeners() {
    const watchlistBtns = document.querySelectorAll('.watchlist-btn');
    watchlistBtns.forEach(btn => {
        btn.addEventListener('click', handleWatchlistToggle);
    });
}

// Handle adding/removing from watchlist
async function handleWatchlistToggle(e) {
    const movieId = e.target.dataset.movieId;
    const isInWatchlist = checkIfInWatchlist(movieId);
    
    if (isInWatchlist) {
        removeFromWatchlist(movieId);
        e.target.textContent = '+ Watchlist';
        e.target.classList.remove('in-watchlist');
    } else {
        // Get movie details and add to watchlist
        try {
            const response = await fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&i=${movieId}`);
            const movie = await response.json();
            addToWatchlist(movie);
            e.target.textContent = '✓ Watchlist';
            e.target.classList.add('in-watchlist');
        } catch (error) {
            console.error('Failed to add to watchlist:', error);
        }
    }
}

// Local storage functions
function getWatchlist() {
    const watchlist = localStorage.getItem('movieWatchlist');
    return watchlist ? JSON.parse(watchlist) : [];
}

function addToWatchlist(movie) {
    const watchlist = getWatchlist();
    const movieData = {
        imdbID: movie.imdbID,
        Title: movie.Title,
        Year: movie.Year,
        Runtime: movie.Runtime,
        Genre: movie.Genre,
        Plot: movie.Plot,
        Poster: movie.Poster,
        imdbRating: movie.imdbRating
    };
    
    if (!watchlist.find(item => item.imdbID === movie.imdbID)) {
        watchlist.push(movieData);
        localStorage.setItem('movieWatchlist', JSON.stringify(watchlist));
    }
}

function removeFromWatchlist(movieId) {
    const watchlist = getWatchlist();
    const updatedWatchlist = watchlist.filter(movie => movie.imdbID !== movieId);
    localStorage.setItem('movieWatchlist', JSON.stringify(updatedWatchlist));
}

function checkIfInWatchlist(movieId) {
    const watchlist = getWatchlist();
    return watchlist.some(movie => movie.imdbID === movieId);
}

// UI state management
function showLoading() {
    hideAllStates();
    movieList.innerHTML = '<div class="loading">Loading...</div>';
    movieList.style.display = 'block';
}

function showFailedSearch() {
    hideAllStates();
    failedSearch.classList.remove('hide');
    failedSearch.classList.add('visible');
}

function hideAllStates() {
    emptyState.classList.add('hide');
    emptyState.classList.remove('visible');
    failedSearch.classList.add('hide');
    failedSearch.classList.remove('visible');
    movieList.style.display = 'none';
}

// Show empty state on page load
document.addEventListener('DOMContentLoaded', function() {
    emptyState.classList.add('visible');
});

// Toggle plot display between short and full
function togglePlot(button) {
    const plotContainer = button.parentElement;
    const shortPlot = plotContainer.querySelector('.short-plot');
    const fullPlot = plotContainer.querySelector('.full-plot');
    
    if (shortPlot.style.display === 'none') {
        // Show short plot
        shortPlot.style.display = 'block';
        fullPlot.style.display = 'none';
        button.textContent = 'Read more';
    } else {
        // Show full plot
        shortPlot.style.display = 'none';
        fullPlot.style.display = 'block';
        button.textContent = 'Read less';
    }
}