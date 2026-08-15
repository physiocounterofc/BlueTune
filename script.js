/* =========================================================

   BLUETUNE
   YouTube Edition

   Recursos:

   ✓ YouTube Search
   ✓ Player
   ✓ Histórico
   ✓ Biblioteca
   ✓ Favoritos
   ✓ Fila
   ✓ localStorage
   ✓ Navegação

========================================================= */


/* =========================================================
   API KEY
========================================================= */

const YOUTUBE_API_KEY =
  "AIzaSyDuZejeym8t-QckVhewgGajcMGkJ6MWFkQ";


const YOUTUBE_SEARCH_URL =
  "https://www.googleapis.com/youtube/v3/search";


/* =========================================================
   STORAGE
========================================================= */

const STORAGE_KEYS = {

  HISTORY:
    "bluetune_history",

  FAVORITES:
    "bluetune_favorites",

  QUEUE:
    "bluetune_queue"

};


/* =========================================================
   ELEMENTOS
========================================================= */

const searchInput =
  document.getElementById(
    "searchInput"
  );


const searchButton =
  document.getElementById(
    "searchButton"
  );


const resultsContainer =
  document.getElementById(
    "results"
  );


const emptyState =
  document.getElementById(
    "emptyState"
  );


const statusElement =
  document.getElementById(
    "status"
  );


const currentThumbnail =
  document.getElementById(
    "currentThumbnail"
  );


const currentTitle =
  document.getElementById(
    "currentTitle"
  );


const currentChannel =
  document.getElementById(
    "currentChannel"
  );


const previousButton =
  document.getElementById(
    "previousButton"
  );


const playButton =
  document.getElementById(
    "playButton"
  );


const nextButton =
  document.getElementById(
    "nextButton"
  );


const progress =
  document.getElementById(
    "progress"
  );


const currentTime =
  document.getElementById(
    "currentTime"
  );


const duration =
  document.getElementById(
    "duration"
  );


/* =========================================================
   ESTADO
========================================================= */

let queue =
  loadStorage(
    STORAGE_KEYS.QUEUE
  );


let history =
  loadStorage(
    STORAGE_KEYS.HISTORY
  );


let favorites =
  loadStorage(
    STORAGE_KEYS.FAVORITES
  );


let currentIndex = -1;

let currentSong = null;

let youtubePlayer = null;

let youtubeReady = false;


/* =========================================================
   STORAGE HELPERS
========================================================= */

function loadStorage(key) {

  try {

    const value =
      localStorage.getItem(key);


    return value
      ? JSON.parse(value)
      : [];

  }

  catch {

    return [];

  }

}


function saveStorage(key, value) {

  localStorage.setItem(
    key,
    JSON.stringify(value)
  );

}


/* =========================================================
   STATUS
========================================================= */

function showStatus(
  message,
  error = false
) {

  if (!message) {

    statusElement.hidden =
      true;

    return;

  }


  statusElement.hidden =
    false;


  statusElement.textContent =
    message;


  statusElement.style.color =
    error
      ? "var(--danger)"
      : "var(--muted)";

}


/* =========================================================
   ESCAPE
========================================================= */

function escapeHTML(value) {

  return String(value ?? "")
    .replace(
      /[&<>"']/g,
      character => {

        const map = {

          "&": "&amp;",

          "<": "&lt;",

          ">": "&gt;",

          '"': "&quot;",

          "'": "&#039;"

        };


        return map[
          character
        ];

      }
    );

}


/* =========================================================
   NORMALIZAR VÍDEO
========================================================= */

function normalizeVideo(item) {

  /*
     A API de pesquisa retorna:

     item.id.videoId

     e

     item.snippet
  */

  if (
    !item ||
    !item.id?.videoId
  ) {

    return null;

  }


  return {

    id:
      item.id.videoId,

    title:
      item.snippet?.title || "",

    channel:
      item.snippet?.channelTitle || "",

    thumbnail:
      item.snippet?.thumbnails?.high?.url ||
      item.snippet?.thumbnails?.medium?.url ||
      item.snippet?.thumbnails?.default?.url ||
      ""

  };

}


/* =========================================================
   VERIFICAR FAVORITO
========================================================= */

function isFavorite(videoId) {

  return favorites.some(
    song => song.id === videoId
  );

}


/* =========================================================
   PESQUISA YOUTUBE
========================================================= */

async function searchYouTube() {

  const query =
    searchInput.value.trim();


  if (!query) {

    searchInput.focus();

    return;

  }


  if (
    !YOUTUBE_API_KEY ||
    YOUTUBE_API_KEY ===
      "COLE_SUA_API_KEY_AQUI"
  ) {

    showStatus(
      "Coloque sua API key no script.js.",
      true
    );

    return;

  }


  /*
     Volta para Home.
  */

  showPage("home");


  showStatus(
    "Pesquisando no YouTube..."
  );


  resultsContainer.innerHTML = "";

  emptyState.hidden = true;


  const parameters =
    new URLSearchParams({

      part: "snippet",

      q: query,

      type: "video",

      maxResults: "24",

      order: "relevance",

      regionCode: "BR",

      relevanceLanguage: "pt",

      videoEmbeddable: "true",

      safeSearch: "moderate",

      key:
        YOUTUBE_API_KEY

    });


  try {

    const response =
      await fetch(
        `${YOUTUBE_SEARCH_URL}?${parameters}`
      );


    const data =
      await response.json();


    if (!response.ok) {

      throw new Error(
        data.error?.message ||
        `Erro HTTP ${response.status}`
      );

    }


    const videos =
      (data.items || [])
        .map(normalizeVideo)
        .filter(Boolean);


    /*
       Nova fila de resultados.
    */

    window.searchResults =
      videos;


    renderSearchResults(
      videos
    );


    if (!videos.length) {

      showStatus(
        "Nenhum resultado encontrado."
      );

    }

    else {

      showStatus(
        `${videos.length} resultados encontrados.`
      );

    }

  }

  catch (error) {

    console.error(error);


    showStatus(
      `Erro ao pesquisar: ${error.message}`,
      true
    );


    emptyState.hidden =
      false;

  }

}


/* =========================================================
   RESULTADOS
========================================================= */

function renderSearchResults(
  videos
) {

  resultsContainer.innerHTML =
    "";


  emptyState.hidden =
    videos.length > 0;


  videos.forEach(
    (video, index) => {

      const card =
        document.createElement(
          "article"
        );


      card.className =
        "result-card";


      const favorite =
        isFavorite(video.id);


      card.innerHTML = `

        <img
          class="result-thumbnail"
          src="${video.thumbnail}"
          alt=""
          loading="lazy"
        >

        <div class="result-info">

          <div class="result-title">
            ${escapeHTML(video.title)}
          </div>

          <div class="result-channel">
            ${escapeHTML(video.channel)}
          </div>

        </div>

        <button
          class="favorite-result"
          title="Favoritar"
        >
          ${favorite ? "♥" : "♡"}
        </button>

      `;


      /*
         Clique no card.
      */

      card.addEventListener(
        "click",
        event => {

          /*
             Se clicou no botão favorito,
             não reproduz.
          */

          if (
            event.target.closest(
              ".favorite-result"
            )
          ) {

            return;

          }


          playSong(
            video
          );

        }
      );


      /*
         Favorito.
      */

      const favoriteButton =
        card.querySelector(
          ".favorite-result"
        );


      favoriteButton.addEventListener(
        "click",
        () => {

          toggleFavorite(
            video
          );


          favoriteButton.textContent =
            isFavorite(video.id)
              ? "♥"
              : "♡";

        }
      );


      resultsContainer.appendChild(
        card
      );

    }
  );

}


/* =========================================================
   PLAYER YOUTUBE
========================================================= */

function loadYouTubeAPI() {

  return new Promise(
    (resolve, reject) => {

      if (
        window.YT &&
        window.YT.Player
      ) {

        resolve();

        return;

      }


      const script =
        document.createElement(
          "script"
        );


      script.src =
        "https://www.youtube.com/iframe_api";


      script.async = true;


      script.onerror =
        reject;


      document.head.appendChild(
        script
      );


      window.onYouTubeIframeAPIReady =
        () => resolve();

    }
  );

}


/* =========================================================
   INIT PLAYER
========================================================= */

async function initializePlayer() {

  try {

    await loadYouTubeAPI();


    youtubePlayer =
      new YT.Player(
        "youtubePlayer",
        {

          width: "1",

          height: "1",

          playerVars: {

            playsinline: 1,

            controls: 0,

            rel: 0

          },


          events: {

            onReady: () => {

              youtubeReady =
                true;

            },


            onStateChange:
              handlePlayerState

          }

        }
      );

  }

  catch (error) {

    console.error(
      "YouTube Player:",
      error
    );

  }

}


/* =========================================================
   PLAYER STATE
========================================================= */

function handlePlayerState(
  event
) {

  if (
    event.data ===
    YT.PlayerState.ENDED
  ) {

    playNext();

  }


  updatePlayerInterface();

}


/* =========================================================
   TOCAR MÚSICA
========================================================= */

function playSong(
  song
) {

  if (!song) {

    return;

  }


  currentSong =
    song;


  /*
     Atualiza player.
  */

  currentThumbnail.src =
    song.thumbnail;


  currentTitle.textContent =
    song.title;


  currentChannel.textContent =
    song.channel;


  /*
     Adiciona ao histórico.
  */

  addToHistory(
    song
  );


  /*
     Adiciona à fila,
     caso ainda não esteja.
  */

  if (
    !queue.some(
      item => item.id === song.id
    )
  ) {

    queue.push(song);

    saveStorage(
      STORAGE_KEYS.QUEUE,
      queue
    );

  }


  /*
     Descobre posição na fila.
  */

  currentIndex =
    queue.findIndex(
      item => item.id === song.id
    );


  /*
     Reproduz.
  */

  if (
    youtubeReady &&
    youtubePlayer
  ) {

    youtubePlayer.loadVideoById(
      song.id
    );

  }

  else {

    initializePlayer()
      .then(() => {

        if (
          youtubePlayer &&
          youtubeReady
        ) {

          youtubePlayer.loadVideoById(
            song.id
          );

        }

      });

  }


  updateLibrary();

}


/* =========================================================
   HISTÓRICO
========================================================= */

function addToHistory(
  song
) {

  /*
     Remove duplicata.
  */

  history =
    history.filter(
      item => item.id !== song.id
    );


  /*
     Coloca o novo no topo.
  */

  history.unshift({

    ...song,

    playedAt:
      Date.now()

  });


  /*
     Máximo 100 músicas.
  */

  history =
    history.slice(
      0,
      100
    );


  saveStorage(
    STORAGE_KEYS.HISTORY,
    history
  );


  updateLibrary();

}


/* =========================================================
   FAVORITOS
========================================================= */

function toggleFavorite(
  song
) {

  const exists =
    isFavorite(song.id);


  if (exists) {

    favorites =
      favorites.filter(
        item => item.id !== song.id
      );

  }

  else {

    favorites.unshift(
      song
    );

  }


  saveStorage(
    STORAGE_KEYS.FAVORITES,
    favorites
  );


  updateLibrary();

}


/* =========================================================
   REMOVER FAVORITO
========================================================= */

function removeFavorite(
  id
) {

  favorites =
    favorites.filter(
      item => item.id !== id
    );


  saveStorage(
    STORAGE_KEYS.FAVORITES,
    favorites
  );


  updateLibrary();

}


/* =========================================================
   FILA
========================================================= */

function removeFromQueue(
  id
) {

  queue =
    queue.filter(
      item => item.id !== id
    );


  saveStorage(
    STORAGE_KEYS.QUEUE,
    queue
  );


  /*
     Recalcula índice.
  */

  if (currentSong) {

    currentIndex =
      queue.findIndex(
        item =>
          item.id ===
          currentSong.id
      );

  }


  updateLibrary();

}


/* =========================================================
   PRÓXIMA
========================================================= */

function playNext() {

  if (!queue.length) {

    return;

  }


  let nextIndex =
    currentIndex + 1;


  /*
     Se chegou ao final,
     volta para o começo.
  */

  if (
    nextIndex >=
    queue.length
  ) {

    nextIndex = 0;

  }


  const nextSong =
    queue[nextIndex];


  if (nextSong) {

    currentIndex =
      nextIndex;


    playSong(
      nextSong
    );

  }

}


/* =========================================================
   ANTERIOR
========================================================= */

function playPrevious() {

  if (!queue.length) {

    return;

  }


  let previousIndex =
    currentIndex - 1;


  if (
    previousIndex < 0
  ) {

    previousIndex =
      queue.length - 1;

  }


  const song =
    queue[previousIndex];


  if (song) {

    currentIndex =
      previousIndex;


    playSong(
      song
    );

  }

}


/* =========================================================
   PLAY / PAUSE
========================================================= */

function togglePlay() {

  if (
    !youtubeReady ||
    !youtubePlayer ||
    !currentSong
  ) {

    return;

  }


  const state =
    youtubePlayer.getPlayerState();


  if (
    state ===
    YT.PlayerState.PLAYING
  ) {

    youtubePlayer.pauseVideo();

  }

  else {

    youtubePlayer.playVideo();

  }

}


/* =========================================================
   FORMATA TEMPO
========================================================= */

function formatTime(
  seconds
) {

  seconds =
    Math.max(
      0,
      Math.floor(
        seconds || 0
      )
    );


  const minutes =
    Math.floor(
      seconds / 60
    );


  const remaining =
    seconds % 60;


  return (
    `${minutes}:` +
    `${String(
      remaining
    ).padStart(2,"0")}`
  );

}


/* =========================================================
   PLAYER UI
========================================================= */

function updatePlayerInterface() {

  if (
    !youtubeReady ||
    !youtubePlayer
  ) {

    return;

  }


  const total =
    youtubePlayer
      .getDuration?.() || 0;


  const current =
    youtubePlayer
      .getCurrentTime?.() || 0;


  progress.max =
    total || 100;


  progress.value =
    current;


  currentTime.textContent =
    formatTime(current);


  duration.textContent =
    formatTime(total);


  const state =
    youtubePlayer
      .getPlayerState();


  playButton.textContent =
    state ===
    YT.PlayerState.PLAYING
      ? "Ⅱ"
      : "▶";

}


/* =========================================================
   RENDER HISTORY
========================================================= */

function renderHistory() {

  const container =
    document.getElementById(
      "historyList"
    );


  if (!history.length) {

    container.innerHTML = `
      <div class="no-content">
        <div>◷</div>
        <p>
          Seu histórico ainda está vazio.
        </p>
      </div>
    `;

    return;

  }


  container.innerHTML =
    history
      .map(
        (song, index) =>
          createLibraryItem(
            song,
            `history-${index}`
          )
      )
      .join("");


  attachLibraryEvents(
    container
  );

}


/* =========================================================
   RENDER FAVORITES
========================================================= */

function renderFavorites() {

  const containers = [

    document.getElementById(
      "favoritesList"
    ),

    document.getElementById(
      "libraryFavorites"
    )

  ];


  containers.forEach(
    container => {

      if (!container) {

        return;

      }


      if (!favorites.length) {

        container.innerHTML = `
          <div class="no-content">
            <div>♡</div>
            <p>
              Nenhuma música favoritada ainda.
            </p>
          </div>
        `;

        return;

      }


      container.innerHTML =
        favorites
          .map(
            (song, index) =>
              createLibraryItem(
                song,
                `favorite-${index}`
              )
          )
          .join("");


      attachLibraryEvents(
        container
      );

    }
  );

}


/* =========================================================
   RENDER QUEUE
========================================================= */

function renderQueue() {

  const container =
    document.getElementById(
      "queueList"
    );


  if (!queue.length) {

    container.innerHTML = `
      <div class="no-content">
        <div>☷</div>
        <p>
          Sua fila está vazia.
        </p>
      </div>
    `;

    return;

  }


  container.innerHTML =
    queue
      .map(
        (song, index) =>
          createLibraryItem(
            song,
            `queue-${index}`
          )
      )
      .join("");


  attachLibraryEvents(
    container
  );

}


/* =========================================================
   ITEM DA BIBLIOTECA
========================================================= */

function createLibraryItem(
  song,
  key
) {

  const favorite =
    isFavorite(song.id);


  return `

    <div
      class="library-item"
      data-id="${song.id}"
    >

      <img
        src="${song.thumbnail}"
        alt=""
        loading="lazy"
      >


      <div class="library-item-info">

        <div class="library-item-title">

          ${escapeHTML(
            song.title
          )}

        </div>


        <div class="library-item-channel">

          ${escapeHTML(
            song.channel
          )}

        </div>

      </div>


      <div class="library-actions">

        <button
          data-action="play"
          title="Reproduzir"
        >
          ▶
        </button>


        <button
          data-action="favorite"
          title="Favoritar"
        >
          ${favorite ? "♥" : "♡"}
        </button>


        <button
          data-action="queue"
          title="Remover da fila"
        >
          ×
        </button>

      </div>

    </div>

  `;

}


/* =========================================================
   EVENTOS DOS ITENS
========================================================= */

function attachLibraryEvents(
  container
) {

  container
    .querySelectorAll(
      ".library-item"
    )
    .forEach(
      item => {

        const id =
          item.dataset.id;


        const song =
          findSong(
            id
          );


        if (!song) {

          return;

        }


        item
          .querySelector(
            '[data-action="play"]'
          )
          .addEventListener(
            "click",
            () => {

              playSong(
                song
              );

            }
          );


        item
          .querySelector(
            '[data-action="favorite"]'
          )
          .addEventListener(
            "click",
            () => {

              toggleFavorite(
                song
              );

            }
          );


        const queueButton =
          item.querySelector(
            '[data-action="queue"]'
          );


        if (queue.some(
          x => x.id === id
        )) {

          queueButton
            .addEventListener(
              "click",
              () => {

                removeFromQueue(
                  id
                );

              }
            );

        }

        else {

          queueButton.textContent =
            "+";

          queueButton.title =
            "Adicionar à fila";


          queueButton
            .addEventListener(
              "click",
              () => {

                addToQueue(
                  song
                );

              }
            );

        }

      }
    );

}


/* =========================================================
   ENCONTRAR MÚSICA
========================================================= */

function findSong(
  id
) {

  return (

    queue.find(
      song => song.id === id
    ) ||

    favorites.find(
      song => song.id === id
    ) ||

    history.find(
      song => song.id === id
    ) ||

    window.searchResults?.find(
      song => song.id === id
    )

  );

}


/* =========================================================
   ADICIONAR À FILA
========================================================= */

function addToQueue(
  song
) {

  if (
    queue.some(
      item => item.id === song.id
    )
  ) {

    return;

  }


  queue.push(
    song
  );


  saveStorage(
    STORAGE_KEYS.QUEUE,
    queue
  );


  updateLibrary();

}


/* =========================================================
   LIMPAR HISTÓRICO
========================================================= */

function clearHistory() {

  if (!history.length) {

    return;

  }


  history = [];


  saveStorage(
    STORAGE_KEYS.HISTORY,
    history
  );


  updateLibrary();

}


/* =========================================================
   LIMPAR FILA
========================================================= */

function clearQueue() {

  queue = [];


  saveStorage(
    STORAGE_KEYS.QUEUE,
    queue
  );


  currentIndex = -1;


  updateLibrary();

}


/* =========================================================
   ATUALIZAR BIBLIOTECA
========================================================= */

function updateLibrary() {

  renderHistory();

  renderFavorites();

  renderQueue();


  /*
     Contadores.
  */

  document.getElementById(
    "favoriteCount"
  ).textContent =
    favorites.length;


  document.getElementById(
    "historyCount"
  ).textContent =
    history.length;


  document.getElementById(
    "queueCount"
  ).textContent =
    queue.length;

}


/* =========================================================
   NAVEGAÇÃO
========================================================= */

function showPage(
  page
) {

  const pages = {

    home:
      document.getElementById(
        "homePage"
      ),

    history:
      document.getElementById(
        "historyPage"
      ),

    library:
      document.getElementById(
        "libraryPage"
      ),

    favorites:
      document.getElementById(
        "favoritesPage"
      ),

    queue:
      document.getElementById(
        "queuePage"
      )

  };


  Object.values(
    pages
  ).forEach(
    element => {

      element.hidden =
        true;

    }
  );


  pages[page].hidden =
    false;


  /*
     Atualiza botão ativo.
  */

  document
    .querySelectorAll(
      ".nav-item"
    )
    .forEach(
      button => {

        button.classList.toggle(
          "active",
          button.dataset.page === page
        );

      }
    );


  /*
     Fecha menu mobile.
  */

  closeSidebar();


  /*
     Atualiza biblioteca.
  */

  updateLibrary();


  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

}


/* =========================================================
   MENU
========================================================= */

const menuButton =
  document.getElementById(
    "menuButton"
  );


const sidebar =
  document.getElementById(
    "sidebar"
  );


const sidebarOverlay =
  document.getElementById(
    "sidebarOverlay"
  );


function openSidebar() {

  sidebar.classList.add(
    "open"
  );

  sidebarOverlay.classList.add(
    "show"
  );

}


function closeSidebar() {

  sidebar.classList.remove(
    "open"
  );

  sidebarOverlay.classList.remove(
    "show"
  );

}


menuButton.addEventListener(
  "click",
  openSidebar
);


sidebarOverlay.addEventListener(
  "click",
  closeSidebar
);


/* =========================================================
   NAV BUTTONS
========================================================= */

document
  .querySelectorAll(
    ".nav-item"
  )
  .forEach(
    button => {

      button.addEventListener(
        "click",
        () => {

          showPage(
            button.dataset.page
          );

        }
      );

    }
  );


/* =========================================================
   EVENTOS PRINCIPAIS
========================================================= */

searchButton.addEventListener(
  "click",
  searchYouTube
);


searchInput.addEventListener(
  "keydown",
  event => {

    if (
      event.key === "Enter"
    ) {

      searchYouTube();

    }

  }
);


playButton.addEventListener(
  "click",
  togglePlay
);


nextButton.addEventListener(
  "click",
  playNext
);


previousButton.addEventListener(
  "click",
  playPrevious
);


/* =========================================================
   PROGRESS
========================================================= */

progress.addEventListener(
  "input",
  () => {

    if (
      !youtubeReady ||
      !youtubePlayer
    ) {

      return;

    }


    youtubePlayer.seekTo(
      Number(
        progress.value
      ),
      true
    );

  }
);


/* =========================================================
   BOTÕES DA BIBLIOTECA
========================================================= */

document
  .getElementById(
    "clearHistoryButton"
  )
  .addEventListener(
    "click",
    clearHistory
  );


document
  .getElementById(
    "clearQueueButton"
  )
  .addEventListener(
    "click",
    clearQueue
  );


/* =========================================================
   UPDATE PLAYER
========================================================= */

setInterval(
  updatePlayerInterface,
  500
);


/* =========================================================
   START
========================================================= */

updateLibrary();

initializePlayer();