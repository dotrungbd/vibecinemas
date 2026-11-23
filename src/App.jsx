import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowRight, Check, ChevronDown, Clock3, Film, Heart, Lightbulb, MapPin,
  LogOut, Menu, Search, Settings, ShieldCheck, Ticket, UserRound, X, Play, Popcorn, CreditCard, Star, Minus, Plus, QrCode,
  MessageCircle, Send,
} from 'lucide-react';
import AdminDashboard from './AdminDashboard.jsx';
import AuthDialog from './AuthDialog.jsx';
import { apiRequest } from './api.js';
import { cinemaLocations, cinemas as seedCinemas, defaultSiteSettings, getShowDates, heroSlides, movies as seedMovies } from './data.js';
import { formatHanoiDate } from './dateTime.js';
import { paymentMethods, paymentMethodLabel } from './paymentMethods.js';
import { getSeatId, getSeatPosition, seatNumbers, seatRows } from './seats.js';
import qrcode from 'qrcode-generator';

const showDates = getShowDates();
function createTicketQrDataUrl(ticketCode) {
  if (!ticketCode) return null;
  const qr = qrcode(0, 'M');
  qr.addData(`${window.location.origin}/ticket/${encodeURIComponent(ticketCode)}`);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
const addOns = [
  { id: 'popcorn', name: 'Bắp rang bơ', detail: 'Vừa · vị nguyên bản', price: 45000, icon: '🍿' },
  { id: 'duo', name: 'Combo đôi', detail: '1 bắp lớn + 2 nước vừa', price: 109000, icon: '🥤' },
  { id: 'nachos', name: 'Nachos phô mai', detail: 'Sốt phô mai · cỡ vừa', price: 59000, icon: '🧀' },
];

const thaiNguyenPricing = {
  title: 'Bảng giá vé 2D - Thái Nguyên',
  sections: [
    {
      format: '2D',
      large: '2D',
      accent: 'pink',
      rows: [
        { label: 'MAD SALE DAY', detail: '(Tặng 01 bắp cho 2 đầu/ 2 người)', price: { adult: '40.000', senior: '40.000' } },
        { label: 'BETA GEN', detail: '(Trước 10h / 18h)', price: { adult: '45.000', senior: '45.000' } },
        { label: 'HAPPY DAY - THỨ 3', detail: 'Thứ 2, 4, 5, 6', price: { adult: '45.000', senior: '45.000' } },
        { label: 'Thứ 7, CN', detail: '', price: { adult: '60.000', senior: '65.000' } },
        { label: 'Ngày lễ', detail: '', price: { adult: '80.000', senior: '80.000' } },
      ],
    },
    {
      format: '3D',
      large: '3D',
      accent: 'green',
      rows: [
        { label: 'MAD SALE DAY', detail: '(Tặng 01 bắp cho 2 đầu/ 2 người)', price: { adult: '60.000', senior: '60.000' } },
        { label: 'BETA GEN', detail: '(Trước 10h / 18h)', price: { adult: '65.000', senior: '65.000' } },
        { label: 'HAPPY DAY - THỨ 3', detail: 'Thứ 2, 4, 5, 6', price: { adult: '65.000', senior: '65.000' } },
        { label: 'Thứ 7, CN', detail: '', price: { adult: '80.000', senior: '85.000' } },
        { label: 'Ngày lễ', detail: '', price: { adult: '100.000', senior: '100.000' } },
      ],
    },
  ],
};

const provincePriceAdjustments = {
  hanoi: 10000,
  hcm: 10000,
  dongnai: 5000,
  khanhhoa: 5000,
  thanhhoa: 5000,
  bacninh: 5000,
};

function formatEstimatedPrice(price, adjustment) {
  const amount = Number(price.replace(/\./g, '')) + adjustment;
  return amount.toLocaleString('vi-VN');
}

function CinemaApp() {
  const [currentPage, setCurrentPage] = useState('home');
  const [detailReturnPage, setDetailReturnPage] = useState('home');
  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('vibe-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeTab, setActiveTab] = useState('now');
  const [cinemaId, setCinemaId] = useState('all');
  const [selectedTheaterId, setSelectedTheaterId] = useState('');
  const [cinemaList, setCinemaList] = useState(seedCinemas);
  const [movieList, setMovieList] = useState(seedMovies);
  const [offerList, setOfferList] = useState([]);
  const [siteSettings, setSiteSettings] = useState(defaultSiteSettings);
  const [selectedDate, setSelectedDate] = useState(showDates[0].key);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [booking, setBooking] = useState(null);
  const [bookingSelection, setBookingSelection] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [savedMovies, setSavedMovies] = useState([]);
  const [paymentReturnReference, setPaymentReturnReference] = useState('');
  const [paymentResult, setPaymentResult] = useState(null);
  const [paymentResultLoading, setPaymentResultLoading] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [myTicketsOpen, setMyTicketsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [trailerMovie, setTrailerMovie] = useState(null);
  const displayedHeroSlides = useMemo(() => movieList.filter((movie) => movie.status === 'now').slice(0, 3).map((movie, index) => {
    const reference = heroSlides.find((slide) => slide.movieId === movie.id);
    return {
      ...(reference ?? heroSlides[index % heroSlides.length]),
      movieId: movie.id,
      title: movie.title,
      copy: movie.synopsis || reference?.copy || 'Khám phá câu chuyện mới trên màn ảnh Vibe.',
      eyebrow: `PHIM ĐANG CHIẾU · ${movie.genre || 'ĐIỆN ẢNH'}`.toLocaleUpperCase('vi'),
      image: movie.image,
      number: `0${index + 1}`,
    };
  }), [movieList]);
  const heroSlidesForDisplay = displayedHeroSlides.length ? displayedHeroSlides : heroSlides;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('vibe-theme', theme);
    } catch {
      // Theme still applies for this session when storage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const reference = url.searchParams.get('reference');
    if (!reference) return;
    setPaymentReturnReference(reference);
    setPaymentError(url.searchParams.get('paymentError') || '');
    url.searchParams.delete('paymentProvider');
    url.searchParams.delete('paymentError');
    url.searchParams.delete('reference');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  async function refreshCatalog() {
    try {
      const catalog = await apiRequest('/api/catalog');
      setMovieList(catalog.movies);
      setCinemaList(catalog.cinemas);
      setOfferList(catalog.offers);
      setSiteSettings(catalog.settings ?? defaultSiteSettings);
    } catch (requestError) {
      setToast(requestError.message);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/catalog'), apiRequest('/api/auth/me')]).then(([catalog, auth]) => {
      if (!active) return;
      setMovieList(catalog.movies);
      setCinemaList(catalog.cinemas);
      setOfferList(catalog.offers);
      setSiteSettings(catalog.settings ?? defaultSiteSettings);
      setCurrentUser(auth.user);
      setAuthLoaded(true);
    }).catch(() => {
      if (active) {
        setAuthLoaded(true);
        setToast('Không kết nối được máy chủ. Hãy khởi động lại ứng dụng.');
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!paymentReturnReference || !authLoaded) return undefined;
    if (!currentUser) {
      setPaymentResult({ error: 'Vui lòng đăng nhập để xem trạng thái thanh toán và vé.' });
      return undefined;
    }

    let active = true;
    let timer;
    const checkPayment = async () => {
      setPaymentResultLoading(true);
      try {
        const result = await apiRequest(`/api/payments/status?reference=${encodeURIComponent(paymentReturnReference)}`);
        if (!active) return;
        setPaymentResult(result.booking);
        if (result.booking.status === 'pending-payment' && result.booking.paymentStatus === 'pending') {
          timer = window.setTimeout(checkPayment, 2000);
        }
      } catch (requestError) {
        if (active) setPaymentResult({ error: requestError.message });
      } finally {
        if (active) setPaymentResultLoading(false);
      }
    };
    checkPayment();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [authLoaded, currentUser, paymentReturnReference]);

  useEffect(() => {
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % heroSlidesForDisplay.length), 7000);
    return () => window.clearInterval(timer);
  }, [heroSlidesForDisplay.length]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [searchOpen]);

  const filteredMovies = useMemo(() => movieList.filter((movie) => {
    const matchesTab = movie.status === activeTab;
    const matchesCinema = cinemaId === 'all' || movie.cinemas.includes(cinemaId);
    const matchesQuery = `${movie.title} ${movie.englishTitle} ${movie.genre}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesTab && matchesCinema && matchesQuery;
  }), [activeTab, cinemaId, movieList, query]);
  const searchResults = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase('vi');
    if (!searchTerm) return [];
    return movieList.filter((movie) => `${movie.title} ${movie.englishTitle} ${movie.genre} ${movie.age}`.toLocaleLowerCase('vi').includes(searchTerm));
  }, [movieList, query]);

  const selectedTheater = cinemaLocations.flatMap((location) => location.theaters).find((theater) => theater.id === selectedTheaterId);
  const currentCinema = selectedTheater?.name ?? cinemaList.find((cinema) => cinema.id === cinemaId)?.name ?? cinemaList[0]?.name ?? 'Tất cả cụm rạp';
  const activeSlideIndex = activeSlide % heroSlidesForDisplay.length;
  const currentSlide = heroSlidesForDisplay[activeSlideIndex];
  const currentHeroMovie = movieList.find((movie) => movie.id === currentSlide.movieId);
  const selectedMovie = movieList.find((movie) => movie.id === selectedMovieId);
  const currentMoviesCount = movieList.filter((movie) => movie.status === 'now').length;
  const upcomingMoviesCount = movieList.filter((movie) => movie.status === 'soon').length;
  const footerLinks = (siteSettings.footerLinks || '').split('\n').map((line) => {
    const [label, url] = line.split('|');
    return { label: label?.trim(), url: url?.trim() };
  }).filter((link) => link.label && /^(#|https:\/\/)/.test(link.url || ''));
  const safeSiteLink = (value) => value?.startsWith('https://') || value?.startsWith('#') ? value : '#about';

  async function logout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
      setCurrentUser(null);
      setAccountMenuOpen(false);
      setAdminOpen(false);
      setToast('Bạn đã đăng xuất.');
    } catch (requestError) {
      setToast(requestError.message);
    }
  }

  function toggleSavedMovie(movieId) {
    setSavedMovies((current) => current.includes(movieId)
      ? current.filter((id) => id !== movieId)
      : [...current, movieId]);
  }

  function openSearchMovie(movie) {
    setActiveTab(movie.status);
    openMovieDetail(movie);
    setQuery(movie.title);
  }

  function openMovieDetail(movie) {
    setSelectedMovieId(movie.id);
    setDetailReturnPage(currentPage === 'movie-detail' ? detailReturnPage : currentPage);
    setCurrentPage('movie-detail');
    setSearchOpen(false);
  }

  function openBookingSchedule(movie, time = '') {
    if (!movie || movie.status !== 'now') return;
    const selectedCinemaId = cinemaId !== 'all' && movie.cinemas.includes(cinemaId) ? cinemaId : movie.cinemas[0];
    const location = cinemaLocations.find((item) => item.provinceId === selectedCinemaId);
    const theater = selectedCinemaId === cinemaId && selectedTheater
      ? selectedTheater
      : location?.theaters[0];
    setBookingSelection({
      movie,
      cinemaId: selectedCinemaId,
      theaterId: theater?.id ?? '',
      date: selectedDate,
      time,
    });
  }

  function startBooking(movie, time) {
    openBookingSchedule(movie, time);
  }

  function confirmBooking(selection) {
    const theater = cinemaLocations.flatMap((location) => location.theaters).find((item) => item.id === selection.theaterId);
    const selectedCinema = cinemaList.find((cinema) => cinema.id === selection.cinemaId);
    setSelectedDate(selection.date);
    setBooking({
      movie: selection.movie,
      time: selection.time,
      date: selection.date,
      step: 0,
      cinemaId: selection.cinemaId,
      theaterId: selection.theaterId,
      cinemaName: theater?.name ?? selectedCinema?.name ?? currentCinema,
    });
    setBookingSelection(null);
  }

  function selectCinema(provinceId, theaterId = '') {
    setCinemaId(provinceId);
    setSelectedTheaterId(theaterId);
  }

  function changeSlide(direction) {
    setActiveSlide((current) => (current + direction + heroSlidesForDisplay.length) % heroSlidesForDisplay.length);
  }

  function scrollToMovies() {
    document.getElementById('movies')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <header className="site-header">
        <div className="header-main shell">
          <a className="brand" href="#top" onClick={() => setCurrentPage('home')} aria-label="Vibe Cinemas - Trang chủ">
            <img className="brand-logo" src="/vibe-cinemas-logo.png" alt="Vibe Cinemas" />
          </a>
          <div className="header-search" ref={searchRef}>
            <Search size={18} />
            <input aria-label="Tìm phim" placeholder="Tìm phim, diễn viên..." value={query} onFocus={() => setSearchOpen(Boolean(query.trim()))} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }} onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false); if (event.key === 'Enter' && searchResults[0]) openSearchMovie(searchResults[0]); }} />
            <kbd>⌘ K</kbd>
            {searchOpen && query.trim() && <div className="movie-search-results" role="listbox" aria-label="Kết quả tìm phim">
              <p>{searchResults.length ? `${searchResults.length} phim phù hợp` : 'Không tìm thấy phim phù hợp'}</p>
              {searchResults.slice(0, 7).map((movie) => <button type="button" role="option" aria-selected="false" className="movie-search-result" key={movie.id} onClick={() => openSearchMovie(movie)}>
                <img src={movie.image} alt="" referrerPolicy="no-referrer" />
                <span className="movie-search-copy"><strong>{movie.title}</strong><small>{movie.genre}{movie.duration > 0 ? ` · ${movie.duration} phút` : ''}</small></span>
                <small className="movie-search-status">{movie.status === 'soon' ? 'Sắp chiếu' : 'Đang chiếu'}</small>
              </button>)}
            </div>}
          </div>
          <CinemaPicker cinemas={cinemaList} provinceId={cinemaId} theaterId={selectedTheaterId} onSelect={selectCinema} />
          <button className="theme-toggle" type="button" onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}>
            <Lightbulb size={18} fill={theme === 'light' ? 'currentColor' : 'none'} />
          </button>
          {currentUser ? <div className="account-wrap">
            <button className="account-button" type="button" onClick={() => setAccountMenuOpen((open) => !open)}><UserRound size={16} /><span>{currentUser.name}</span><ChevronDown size={14} /></button>
            {accountMenuOpen && <div className="account-menu"><span className="account-email">{currentUser.email}</span><button type="button" onClick={() => { setMyTicketsOpen(true); setAccountMenuOpen(false); }}><Ticket size={15} /> Lịch sử đặt vé</button>{currentUser.role === 'admin' && <button type="button" onClick={() => { setAdminOpen(true); setAccountMenuOpen(false); }}><Settings size={15} /> Quản trị website</button>}<button type="button" onClick={logout}><LogOut size={15} /> Đăng xuất</button></div>}
          </div> : <div className="auth-actions"><button className="login-button" type="button" onClick={() => setAuthOpen(true)}>Đăng nhập</button><button className="signup-button" type="button" onClick={() => setAuthOpen(true)}>Đăng ký</button></div>}
          <button className="mobile-menu-button" aria-label="Mở menu" type="button" onClick={() => setMobileMenuOpen((open) => !open)}><Menu size={22} /></button>
        </div>
        <nav className={`nav-bar ${mobileMenuOpen ? 'nav-open' : ''} ${currentPage !== 'home' ? 'page-active' : ''}`} aria-label="Điều hướng chính">
          <div className="shell nav-inner">
            <button type="button" className={currentPage === 'schedule' ? 'active' : ''} onClick={() => { setCurrentPage('schedule'); setMobileMenuOpen(false); }}>LỊCH CHIẾU THEO RẠP</button>
            <button type="button" className={currentPage === 'movies' ? 'active' : ''} onClick={() => { setCurrentPage('movies'); setMobileMenuOpen(false); }}>PHIM</button>
            <button type="button" className={currentPage === 'cinemas' ? 'active' : ''} onClick={() => { setCurrentPage('cinemas'); setMobileMenuOpen(false); }}>RẠP</button>
            <button type="button" className={currentPage === 'pricing' ? 'active' : ''} onClick={() => { setCurrentPage('pricing'); setMobileMenuOpen(false); }}>GIÁ VÉ</button>
            <button type="button" className={currentPage === 'offers' ? 'active' : ''} onClick={() => { setCurrentPage('offers'); setMobileMenuOpen(false); }}>TIN MỚI VÀ ƯU ĐÃI</button>
          </div>
        </nav>
      </header>

      <main id="top">
        {adminOpen && currentUser?.role === 'admin' ? <AdminDashboard user={currentUser} onBack={() => setAdminOpen(false)} onCatalogChange={refreshCatalog} notify={setToast} />
          : currentPage === 'movie-detail' ? <MovieDetailPage movie={selectedMovie} cinemaId={cinemaId} theaterId={selectedTheaterId} cinemaName={currentCinema} date={selectedDate} onBack={() => setCurrentPage(detailReturnPage)} onBook={startBooking} onSchedule={openBookingSchedule} onTrailer={setTrailerMovie} />
          : currentPage === 'pricing' ? <PricingPage cinemaId={cinemaId} cinemaList={cinemaList} onCinemaChange={setCinemaId} onBack={() => setCurrentPage('home')} />
            : currentPage === 'schedule' ? <SchedulePage cinemaId={cinemaId} theaterId={selectedTheaterId} cinemaList={cinemaList} movies={movieList.filter((movie) => movie.status === 'now' && (cinemaId === 'all' || movie.cinemas.includes(cinemaId)))} dates={showDates} selectedDate={selectedDate} onCinemaChange={selectCinema} onDateChange={setSelectedDate} onBook={startBooking} onDetails={openMovieDetail} />
                : currentPage === 'movies' ? <MoviesPage movies={filteredMovies} cinemaId={cinemaId} theaterId={selectedTheaterId} selectedDate={selectedDate} activeTab={activeTab} onTabChange={setActiveTab} savedMovies={savedMovies} onToggleSave={toggleSavedMovie} onBook={startBooking} onSchedule={openBookingSchedule} onTrailer={setTrailerMovie} onDetails={openMovieDetail} />
                : currentPage === 'cinemas' ? <CinemasPage cinemas={cinemaList} onShowtimes={(id) => { selectCinema(id); setCurrentPage('schedule'); }} />
                  : currentPage === 'offers' ? <OffersPage offers={offerList} notify={setToast} /> : <>
        <section className="hero" aria-label="Phim nổi bật">
          {heroSlidesForDisplay.map((slide, index) => (
            <div className={`hero-slide ${index === activeSlideIndex ? 'is-active' : ''}`} key={slide.number} style={{ backgroundImage: `linear-gradient(90deg, rgba(5, 19, 39, .92) 0%, rgba(5, 19, 39, .64) 44%, rgba(5, 19, 39, .06) 100%), linear-gradient(0deg, rgba(5, 19, 39, .35), transparent 40%), url("${slide.image}")` }} aria-hidden={index !== activeSlideIndex} />
          ))}
          <div className="hero-grain" />
          <div className="shell hero-content" key={currentSlide.number}>
            <p className="eyebrow"><span className="eyebrow-line" />{currentSlide.eyebrow}</p>
            <h1>{currentSlide.title.split('\n').map((line) => <span key={line}>{line}</span>)}</h1>
            <p className="hero-copy">{currentSlide.copy}</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => { if (currentHeroMovie?.status === 'now') openBookingSchedule(currentHeroMovie); else scrollToMovies(); }} type="button">
                <Ticket size={17} /> Đặt vé ngay <ArrowRight size={17} />
              </button>
              <button className="trailer-button" onClick={() => setTrailerMovie(movieList.find((movie) => movie.id === currentSlide.movieId) ?? null)} type="button"><span><Play size={14} fill="currentColor" /></span> Xem trailer</button>
            </div>
            <div className="hero-meta"><span>{currentHeroMovie?.age || 'Phim Vibe'}</span><i /> {currentHeroMovie?.format || '2D'} {currentHeroMovie?.duration > 0 && <><i /> {currentHeroMovie.duration} phút</>}</div>
          </div>
          <div className="shell hero-controls">
            <div className="hero-count"><span>{currentSlide.number}</span><b />0{heroSlidesForDisplay.length}</div>
            <div className="hero-arrows">
              <button type="button" aria-label="Banner trước" onClick={() => changeSlide(-1)}><ArrowLeft size={18} /></button>
              <button type="button" aria-label="Banner tiếp theo" onClick={() => changeSlide(1)}><ArrowRight size={18} /></button>
            </div>
          </div>
          <button className="scroll-hint" onClick={scrollToMovies} type="button" aria-label="Cuộn đến danh sách phim"><ArrowDown size={17} /></button>
        </section>

        <section className="booking-strip" id="showtimes">
          <div className="shell booking-strip-inner">
            <div className="strip-title"><span className="strip-icon"><Ticket size={19} /></span><div><strong>Chọn phim, chọn giờ</strong><small>Giữ ghế 15 phút · thanh toán nhiều phương thức</small></div></div>
            <div className="strip-divider" />
            <div className="strip-cinema"><span>CỤM RẠP</span><CinemaPicker cinemas={cinemaList} provinceId={cinemaId} theaterId={selectedTheaterId} onSelect={selectCinema} compact /></div>
            <div className="strip-divider date-divider" />
            <div className="date-picker" aria-label="Chọn ngày chiếu">
              {showDates.slice(0, 5).map((date) => <button type="button" key={date.key} className={selectedDate === date.key ? 'date-option selected' : 'date-option'} onClick={() => setSelectedDate(date.key)}><span>{date.weekday}</span><strong>{date.day}<small>/{date.month}</small></strong></button>)}
            </div>
            <button type="button" className="strip-find" onClick={scrollToMovies}>Tìm suất chiếu <ArrowRight size={16} /></button>
          </div>
        </section>

        <section className="movies-section shell" id="movies">
          <div className="section-heading">
            <div><p className="section-kicker">MÀN ẢNH HÔM NAY</p><h2>Chọn phim, <span>chọn mood.</span></h2></div>
            <a className="text-link" href="#showtimes">Xem tất cả lịch chiếu <ArrowRight size={16} /></a>
          </div>
          <div className="movie-toolbar">
            <div className="movie-tabs" role="tablist" aria-label="Phân loại phim">
              <button type="button" role="tab" aria-selected={activeTab === 'now'} className={activeTab === 'now' ? 'active' : ''} onClick={() => setActiveTab('now')}>Đang chiếu <span>{currentMoviesCount}</span></button>
              <button type="button" role="tab" aria-selected={activeTab === 'soon'} className={activeTab === 'soon' ? 'active' : ''} onClick={() => setActiveTab('soon')}>Sắp chiếu <span>{upcomingMoviesCount}</span></button>
            </div>
            <div className="movie-filter-note"><MapPin size={14} /> {currentCinema} <span>·</span> {formatHanoiDate(selectedDate, { day: 'numeric', month: 'long' })}</div>
          </div>
          {filteredMovies.length > 0 ? <div className="movie-grid">
            {filteredMovies.map((movie, index) => <MovieCard key={movie.id} movie={movie} cinemaId={cinemaId} theaterId={selectedTheaterId} date={selectedDate} index={index} isSaved={savedMovies.includes(movie.id)} onToggleSave={toggleSavedMovie} onBook={startBooking} onSchedule={openBookingSchedule} onTrailer={setTrailerMovie} onDetails={openMovieDetail} />)}
          </div> : <div className="empty-state"><Film size={26} /><strong>Chưa tìm thấy phim phù hợp</strong><span>Thử đổi từ khóa hoặc chọn cụm rạp khác nhé.</span></div>}
          <button className="more-movies" onClick={() => setActiveTab(activeTab === 'now' ? 'soon' : 'now')} type="button">{activeTab === 'now' ? 'Khám phá phim sắp chiếu' : 'Quay lại phim đang chiếu'} <ArrowRight size={16} /></button>
        </section>

        <section className="perks-row shell" id="about">
          <div className="perk"><span className="perk-icon"><Ticket size={20} /></span><div><strong>Giữ chỗ trực tuyến</strong><small>Chờ Admin xác nhận vé</small></div></div>
          <div className="perk"><span className="perk-icon"><ShieldCheck size={20} /></span><div><strong>QR & ví điện tử</strong><small>Admin xác nhận sau khi đối soát</small></div></div>
          <div className="perk"><span className="perk-icon"><Popcorn size={20} /></span><div><strong>Combo ngon, giá vui</strong><small>Ưu đãi riêng cho thành viên</small></div></div>
          <div className="perk"><span className="perk-icon"><MapPin size={20} /></span><div><strong>Rạp gần bạn</strong><small>Ngày càng nhiều điểm đến</small></div></div>
        </section>
        </>}
      </main>

      <footer className="site-footer">
        <div className="shell footer-main">
          <div className="footer-brand-column"><a className="brand footer-brand" href="#top" aria-label="Vibe Cinemas - Trang chủ"><img className="brand-logo" src="/vibe-cinemas-logo.png" alt="Vibe Cinemas" /></a><p>Mỗi bộ phim là một thế giới.<br />Cùng Vibe bước vào nhé.</p><div className="socials"><a href={safeSiteLink(siteSettings.facebookUrl)} aria-label="Facebook">f</a><a href={safeSiteLink(siteSettings.youtubeUrl)} aria-label="YouTube">▶</a><a href={safeSiteLink(siteSettings.tiktokUrl)} aria-label="TikTok">♪</a><a href={safeSiteLink(siteSettings.instagramUrl)} aria-label="Instagram">ig</a></div></div>
          <div className="footer-column"><strong>Cụm rạp Vibe</strong>{cinemaList.filter((cinema) => cinema.id !== 'all').map((cinema) => <a href="#showtimes" key={cinema.id} onClick={() => setCinemaId(cinema.id)}>{cinema.name}</a>)}</div>
          <div className="footer-column"><strong>Thông tin & chính sách</strong>{footerLinks.map((link) => <a href={link.url} key={`${link.label}-${link.url}`}>{link.label}</a>)}</div>
          <div className="footer-column footer-contact"><strong>{siteSettings.companyName}</strong><p>Mã ĐKDN: {siteSettings.registrationNumber}</p><p>{siteSettings.companyAddress}</p><b>Chăm sóc khách hàng</b><a href={`tel:${siteSettings.supportPhone}`}>Hotline: {siteSettings.supportPhone}</a><a href={`mailto:${siteSettings.supportEmail}`}>{siteSettings.supportEmail}</a><b>Quảng cáo & hợp tác</b><a href={`tel:${siteSettings.advertisingPhone}`}>{siteSettings.advertisingPhone} · {siteSettings.advertisingEmail}</a><a href={`tel:${siteSettings.businessPhone}`}>{siteSettings.businessPhone} · {siteSettings.businessEmail}</a></div>
          <div className="footer-column payment-column"><strong>Phương thức thanh toán</strong><div className="payment-methods"><span>VietQR</span><span>ShopeePay</span><span>MoMo</span><span>ZaloPay</span></div><small>Thanh toán cần Admin đối soát thủ công.<br />Hotline <b>{siteSettings.supportPhone}</b> · 08:00 – 22:00</small></div>
        </div>
        <div className="footer-bottom"><div className="shell"><span>© 2026 {siteSettings.companyName}. Tất cả vì những khoảnh khắc đáng nhớ.</span><span>Made for movie people <span className="footer-heart">♥</span></span></div></div>
      </footer>

      <ChatbotWidget siteSettings={siteSettings} />
      {bookingSelection && <BookingScheduleDialog selection={bookingSelection} cinemaList={cinemaList} onClose={() => setBookingSelection(null)} onConfirm={confirmBooking} />}
      {booking && <BookingDialog booking={booking} date={booking.date} offers={offerList} onClose={() => setBooking(null)} onRequireAuth={() => setAuthOpen(true)} onComplete={(completedOrder) => { setBooking(null); setToast(completedOrder?.status === 'confirmed' ? 'Đặt vé thành công. Vé đã lưu trong lịch sử đặt vé.' : completedOrder?.status === 'cancelled' ? 'Thanh toán không thành công.' : completedOrder?.paymentStatus === 'awaiting-admin-review' ? 'Yêu cầu thanh toán đang được xử lý.' : 'Đã gửi yêu cầu đặt chỗ. Vui lòng chờ Admin xác nhận.'); }} />}
      {paymentReturnReference && <PaymentResultDialog booking={paymentResult} loading={paymentResultLoading} paymentError={paymentError} isAuthenticated={Boolean(currentUser)} onClose={() => { setPaymentReturnReference(''); setPaymentResult(null); setPaymentError(''); }} onRequireAuth={() => setAuthOpen(true)} />}
      {myTicketsOpen && <MyTicketsDialog movieList={movieList} onClose={() => setMyTicketsOpen(false)} />}
      {trailerMovie && <TrailerDialog movie={trailerMovie} onClose={() => setTrailerMovie(null)} />}
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} onAuthenticated={(user) => { setCurrentUser(user); setAuthOpen(false); setToast(`Xin chào ${user.name}!`); }} />}
      {toast && <div className="toast-message" role="status"><Check size={17} />{toast}</div>}
    </>
  );
}

function SchedulePage({ cinemaId, theaterId, cinemaList, movies, dates, selectedDate, onCinemaChange, onDateChange, onBook, onDetails }) {
  return (
    <section className="content-page shell" aria-labelledby="schedule-title">
      <div className="content-page-heading"><p className="section-kicker">CHỌN RẠP · CHỌN NGÀY · CHỌN PHIM</p><h1 id="schedule-title">Lịch chiếu theo rạp</h1><p>Xem lịch nội bộ do Vibe tự tạo cho các cụm rạp và ngày đã chọn.</p></div>
      <div className="schedule-toolbar">
        <CinemaPicker cinemas={cinemaList} provinceId={cinemaId} theaterId={theaterId} onSelect={onCinemaChange} compact />
        <div className="date-picker schedule-dates">{dates.slice(0, 7).map((date) => <button type="button" key={date.key} className={selectedDate === date.key ? 'date-option selected' : 'date-option'} onClick={() => onDateChange(date.key)}><span>{date.weekday}</span><strong>{date.day}<small>/{date.month}</small></strong></button>)}</div>
      </div>
      {movies.length ? <div className="schedule-list">{movies.map((movie) => { const showtimes = getMovieShowtimes(movie, cinemaId, selectedDate, theaterId); const autoGenerated = isAutoGeneratedShowtime(movie, selectedDate, cinemaId, theaterId); return <article className="schedule-movie" key={movie.id}><img src={movie.image} alt={`Áp phích ${movie.title}`} referrerPolicy="no-referrer" /><div className="schedule-movie-copy"><div className="schedule-movie-heading"><div><button className="schedule-title-button" type="button" onClick={() => onDetails(movie)}>{movie.title}</button><p>{movie.genre}{movie.duration > 0 ? ` · ${movie.duration} phút` : ''} · {movie.age}</p></div><span>{movie.format}</span></div>{showtimes.length ? <>{autoGenerated && <p className="generated-schedule-label">Lịch nội bộ tự tạo · chưa được rạp xác nhận</p>}<div className="showtime-list">{showtimes.map((time) => <button type="button" key={time} onClick={() => onBook(movie, time)}>{time}</button>)}</div></> : <p className="movie-detail-no-showtimes">Chưa có suất chiếu trong lịch nội bộ cho ngày này.</p>}</div></article>; })}</div> : <div className="pricing-unavailable"><Film size={26} /><strong>Chưa có phim trong danh mục</strong><span>Hãy chọn cụm rạp khác hoặc xem lại sau.</span></div>}
    </section>
  );
}

function CinemaPicker({ cinemas, provinceId, theaterId, onSelect, compact = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedProvinceId, setExpandedProvinceId] = useState(provinceId === 'all' ? '' : provinceId);
  const pickerRef = useRef(null);
  const provinceOptions = cinemas.filter((cinema) => cinema.id === 'all' || cinemaLocations.some((location) => location.provinceId === cinema.id));
  const selectedProvince = provinceOptions.find((cinema) => cinema.id === provinceId);
  const selectedBranch = cinemaLocations.flatMap((location) => location.theaters).find((theater) => theater.id === theaterId);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!pickerRef.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [isOpen]);

  function choose(province, branchId = '') {
    onSelect(province.id, branchId);
    setExpandedProvinceId(province.id);
    setIsOpen(false);
  }

  return (
    <div className={`cinema-picker ${compact ? 'compact' : ''}`} ref={pickerRef}>
      <button type="button" className="cinema-picker-trigger" aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)}>
        <MapPin size={compact ? 15 : 17} /><span>{selectedBranch?.name ?? selectedProvince?.name ?? 'Tất cả cụm rạp'}</span><ChevronDown size={compact ? 14 : 15} />
      </button>
      {isOpen && <div className="cinema-picker-menu" role="dialog" aria-label="Chọn tỉnh và rạp">
        <button type="button" className={`cinema-picker-all ${provinceId === 'all' ? 'selected' : ''}`} onClick={() => choose(provinceOptions[0])}>Tất cả cụm rạp</button>
        {provinceOptions.filter((province) => province.id !== 'all').map((province) => {
          const location = cinemaLocations.find((item) => item.provinceId === province.id);
          const expanded = expandedProvinceId === province.id;
          return <div className="cinema-province" key={province.id}>
            <button type="button" className={`cinema-province-row ${provinceId === province.id ? 'selected' : ''}`} aria-expanded={expanded} onClick={() => setExpandedProvinceId(expanded ? '' : province.id)}><span>{province.name}</span><ChevronDown size={15} /></button>
            {expanded && <div className="cinema-branches"><button type="button" className={!theaterId && provinceId === province.id ? 'selected' : ''} onClick={() => choose(province)}>Tất cả rạp tại {province.name}</button>{location?.theaters.map((theater) => <button type="button" className={theater.id === theaterId ? 'selected' : ''} key={theater.id} onClick={() => choose(province, theater.id)}>{theater.name}</button>)}</div>}
          </div>;
        })}
      </div>}
    </div>
  );
}

function MoviesPage({ movies, cinemaId, theaterId, selectedDate, activeTab, onTabChange, savedMovies, onToggleSave, onBook, onSchedule, onTrailer, onDetails }) {
  const [genreFilter, setGenreFilter] = useState('all');
  const genres = [...new Set(movies.flatMap((movie) => movie.genre.split(',').map((genre) => genre.trim())))];
  const visibleMovies = genreFilter === 'all' ? movies : movies.filter((movie) => movie.genre.split(',').some((genre) => genre.trim() === genreFilter));

  return (
    <section className="movies-page shell" aria-labelledby="movies-page-title">
      <div className="content-page-heading"><p className="section-kicker">VŨ TRỤ ĐIỆN ẢNH VIBE</p><h1 id="movies-page-title">Danh sách phim</h1><p>Khám phá phim đang chiếu và phim sắp ra mắt.</p></div>
      <div className="movie-toolbar"><div className="movie-tabs" role="tablist" aria-label="Phân loại phim"><button type="button" role="tab" aria-selected={activeTab === 'now'} className={activeTab === 'now' ? 'active' : ''} onClick={() => { onTabChange('now'); setGenreFilter('all'); }}>Đang chiếu</button><button type="button" role="tab" aria-selected={activeTab === 'soon'} className={activeTab === 'soon' ? 'active' : ''} onClick={() => { onTabChange('soon'); setGenreFilter('all'); }}>Sắp chiếu</button></div><label className="genre-filter"><span>THỂ LOẠI</span><select value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}><option value="all">Tất cả thể loại</option>{genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}</select><ChevronDown size={14} /></label></div>
      {visibleMovies.length ? <div className="movie-grid">{visibleMovies.map((movie, index) => <MovieCard key={movie.id} movie={movie} cinemaId={cinemaId} theaterId={theaterId} date={selectedDate} index={index} isSaved={savedMovies.includes(movie.id)} onToggleSave={onToggleSave} onBook={onBook} onSchedule={onSchedule} onTrailer={onTrailer} onDetails={onDetails} />)}</div> : <div className="empty-state"><Film size={26} /><strong>Không tìm thấy phim phù hợp</strong><span>Thử chọn thể loại khác.</span></div>}
    </section>
  );
}

function MovieDetailPage({ movie, cinemaId, theaterId, cinemaName, date, onBack, onBook, onSchedule, onTrailer }) {
  if (!movie) return <section className="movie-detail-page shell"><div className="pricing-unavailable"><Film size={26} /><strong>Không tìm thấy phim</strong><button className="primary-button" type="button" onClick={onBack}>Quay lại danh sách phim</button></div></section>;

  const showtimes = getMovieShowtimes(movie, cinemaId, date, theaterId);
  const autoGenerated = isAutoGeneratedShowtime(movie, date, cinemaId, theaterId);
  const dateLabel = formatHanoiDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  function bookNow() {
    onSchedule(movie);
  }

  return (
    <section className="movie-detail-page shell" aria-labelledby="movie-detail-title">
      <button className="pricing-back" type="button" onClick={onBack}><ArrowLeft size={16} /> Quay lại danh sách phim</button>
      <div className="movie-detail-layout">
        <div className="movie-detail-poster"><img src={movie.image} alt={`Poster phim ${movie.title}`} referrerPolicy="no-referrer" /><span className={`age-badge age-${movie.age.toLowerCase()}`}>{movie.age}</span></div>
        <div className="movie-detail-content">
          <p className="section-kicker">{movie.status === 'soon' ? 'PHIM SẮP CHIẾU' : 'PHIM ĐANG CHIẾU'}</p>
          <h1 id="movie-detail-title">{movie.title}</h1>
          <p className="movie-detail-genre">{movie.genre}</p>
          <div className="movie-detail-facts">
            {movie.duration > 0 && <div><span>THỜI LƯỢNG</span><strong>{movie.duration} phút</strong></div>}
            <div><span>ĐỊNH DẠNG</span><strong>{movie.format || '2D'}</strong></div>
            {movie.language && <div><span>NGÔN NGỮ</span><strong>{movie.language}</strong></div>}
            {movie.releaseDate && <div><span>KHỞI CHIẾU</span><strong>{movie.releaseDate}</strong></div>}
          </div>
          <div className="movie-detail-credits">
            {movie.director && <p><strong>Đạo diễn</strong><span>{movie.director}</span></p>}
            {movie.cast && <p><strong>Diễn viên</strong><span>{movie.cast}</span></p>}
          </div>
          <div className="movie-detail-synopsis"><h2>Nội dung phim</h2><p>{movie.synopsis || 'Thông tin nội dung phim đang được cập nhật.'}</p></div>
          <div className="movie-detail-screenings">
            <div><h2>Suất chiếu</h2><p>{cinemaName} · {dateLabel}</p></div>
            {showtimes.length ? <>{autoGenerated && <p className="generated-schedule-label">Lịch nội bộ tự tạo · chưa được rạp xác nhận</p>}<div className="showtime-list">{showtimes.map((time) => <button type="button" key={time} onClick={() => onBook(movie, time)}>{time}</button>)}</div></> : <p className="movie-detail-no-showtimes">Chưa có lịch nội bộ cho rạp và ngày này.</p>}
          </div>
        </div>
      </div>
      <div className="movie-detail-actions">
        {movie.status === 'soon' ? <button className="primary-button" type="button" disabled>Chưa mở bán</button> : <button className="primary-button" type="button" onClick={bookNow}><Ticket size={17} /> Đặt vé ngay</button>}
        <button className="movie-detail-trailer" type="button" onClick={() => onTrailer(movie)} disabled={!movie.trailerId}><Play size={16} fill="currentColor" /> Xem trailer</button>
      </div>
    </section>
  );
}

function CinemasPage({ cinemas, onShowtimes }) {
  return (
    <section className="content-page shell" aria-labelledby="cinemas-title">
      <div className="content-page-heading"><p className="section-kicker">ĐIỂM HẸN ĐIỆN ẢNH</p><h1 id="cinemas-title">Cụm rạp Vibe</h1><p>Chọn rạp để xem lịch chiếu và suất còn vé.</p></div>
      <div className="cinema-grid">{cinemas.filter((cinema) => cinema.id !== 'all').map((cinema) => { const location = cinemaLocations.find((item) => item.provinceId === cinema.id); return <article className="cinema-card" key={cinema.id}><span className="cinema-card-icon"><MapPin size={20} /></span><p>{cinema.city || cinema.name}</p><h2>{cinema.name}</h2><ul className="cinema-branch-list">{location?.theaters.map((theater) => <li key={theater.id}>{theater.name}</li>)}</ul><button type="button" className="primary-button" onClick={() => onShowtimes(cinema.id)}>Xem lịch chiếu <ArrowRight size={15} /></button></article>; })}</div>
    </section>
  );
}

function OffersPage({ offers, notify }) {
  async function copyOffer(code) {
    try {
      await navigator.clipboard.writeText(code);
      notify(`Đã sao chép mã ${code}.`);
    } catch {
      notify(`Mã ưu đãi: ${code}`);
    }
  }

  return (
    <section className="content-page shell" aria-labelledby="offers-title">
      <div className="content-page-heading"><p className="section-kicker">VIBE REWARDS</p><h1 id="offers-title">Tin mới và ưu đãi</h1><p>Cập nhật ưu đãi đang có tại Vibe Cinemas.</p></div>
      {offers.length ? <div className="offers-grid">{offers.map((offer) => <article className="offer-card" key={offer.id}><span className="offer-discount">-{offer.discount}%</span><p>ƯU ĐÃI VIBE</p><h2>{offer.title}</h2><span>{offer.detail}</span><button type="button" className="primary-button" onClick={() => copyOffer(offer.code)}>{offer.code} <Ticket size={15} /></button></article>)}</div> : <div className="pricing-unavailable"><Ticket size={26} /><strong>Chưa có ưu đãi mới</strong><span>Ưu đãi mới sẽ được cập nhật tại đây.</span></div>}
    </section>
  );
}

function PricingPage({ cinemaId, cinemaList, onCinemaChange, onBack }) {
  const cinemaName = cinemaList.find((cinema) => cinema.id === cinemaId)?.name;
  const priceAdjustment = provincePriceAdjustments[cinemaId] ?? 0;
  const isEstimate = cinemaId !== 'thainguyen';

  return (
    <section className="pricing-page shell" aria-labelledby="pricing-page-title">
      <button className="pricing-back" type="button" onClick={onBack}><ArrowLeft size={16} /> Về trang chủ</button>
      <div className="pricing-page-heading">
        <div><p className="section-kicker">THÔNG TIN DỊCH VỤ</p><h1 id="pricing-page-title">Bảng giá vé</h1><p>Chọn cụm rạp để xem giá vé và ưu đãi áp dụng.</p></div>
        <label className="pricing-page-select"><span>CỤM RẠP</span><select value={cinemaId} onChange={(event) => onCinemaChange(event.target.value)} aria-label="Chọn cụm rạp để xem giá vé">{cinemaList.map((cinema) => <option value={cinema.id} key={cinema.id}>{cinema.name}</option>)}</select><ChevronDown size={16} /></label>
      </div>
      {cinemaId !== 'all' ? <>
        <h2 className="pricing-header">{isEstimate ? `GIÁ VÉ THAM KHẢO - ${cinemaName}` : 'GIÁ VÉ RẠP BETA THÁI NGUYÊN'}</h2>
        {isEstimate && <p className="pricing-estimate-note" role="note"><strong>Giá tham khảo do Vibe ước tính, chưa phải giá chính thức.</strong> Lấy Thái Nguyên làm mốc: Hà Nội và TP. Hồ Chí Minh cộng 10.000đ; Đồng Nai, Khánh Hòa, Thanh Hóa và Bắc Ninh cộng 5.000đ; các tỉnh còn lại giữ mức gốc. Giá này chỉ hiển thị tại bảng tham khảo, chưa áp dụng vào tổng tiền đặt vé.</p>}
        {thaiNguyenPricing.sections.map((section) => (
          <div className={`pricing-table ${section.accent}`} key={section.format}>
            <div className="pricing-figure">{section.large}</div>
            <div className="pricing-headings">
              <div className="pricing-name">NGƯỜI LỚN</div>
              <div className="pricing-name pricing-name-alt">HS - SV, TRẺ EM, NGƯỜI CAO TUỔI</div>
            </div>
            <div className="pricing-body">
              {section.rows.map((row) => (
                <div className="pricing-row" key={`${section.format}-${row.label}`}>
                  <div className="pricing-label"><span>{row.label}</span>{row.detail && <small>{row.detail}</small>}</div>
                  <div className="pricing-price">{formatEstimatedPrice(row.price.adult, priceAdjustment)}</div>
                  <div className="pricing-price pricing-price-alt">{formatEstimatedPrice(row.price.senior, priceAdjustment)}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </> : <div className="pricing-unavailable"><Ticket size={26} /><strong>Chọn cụm rạp để xem bảng giá</strong><span>Bảng gốc: Beta Thái Nguyên; các tỉnh khác là giá tham khảo do Vibe ước tính.</span></div>}
    </section>
  );
}

function getMovieShowtimes(movie, cinemaId, date, theaterId = '') {
  if (movie.status !== 'now') return [];
  if (movie.showtimesByCinemaDate) {
    const defaultTheaterId = cinemaLocations.find((location) => location.provinceId === cinemaId)?.theaters[0]?.id;
    return movie.showtimesByCinemaDate[date]?.[theaterId || defaultTheaterId] ?? movie.showtimesByCinemaDate[date]?.[cinemaId] ?? [];
  }
  return movie.showtimesByCinema?.[cinemaId] ?? movie.showtimes ?? [];
}

function isAutoGeneratedShowtime(movie, date, cinemaId, theaterId = '') {
  const generated = movie.autoGeneratedShowtimesByCinemaDate?.[date];
  const defaultTheaterId = cinemaLocations.find((location) => location.provinceId === cinemaId)?.theaters[0]?.id;
  return Boolean(generated?.[theaterId || defaultTheaterId] || generated?.[cinemaId]);
}

function MovieCard({ movie, cinemaId, theaterId, date, index, onBook, onSchedule, onTrailer, onDetails, isSaved, onToggleSave }) {
  const showtimes = getMovieShowtimes(movie, cinemaId, date, theaterId);
  const autoGenerated = isAutoGeneratedShowtime(movie, date, cinemaId, theaterId);

  return (
    <article className="movie-card" style={{ '--card-delay': `${index * 70}ms` }}>
      <div className="poster-wrap" style={{ '--poster-accent': movie.accent }}>
        <button className="poster-details-trigger" type="button" onClick={() => onDetails(movie)} aria-label={`Xem thông tin phim ${movie.title}`}><img src={movie.image} alt={`Áp phích phim ${movie.title}`} loading="lazy" referrerPolicy="no-referrer" style={{ objectPosition: movie.imagePosition }} /></button>
        <div className="poster-shade" />
        <span className={`age-badge age-${movie.age.toLowerCase()}`}>{movie.age}</span>
        {movie.rating && <span className="poster-rating"><Star size={12} fill="currentColor" />{movie.rating}</span>}
        <button className={`save-button ${isSaved ? 'saved' : ''}`} type="button" onClick={(event) => { event.stopPropagation(); onToggleSave(movie.id); }} aria-label={isSaved ? `Bỏ lưu phim ${movie.title}` : `Lưu phim ${movie.title}`}>
          <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
        {movie.trailerId && <button className="poster-play" type="button" onClick={() => onTrailer(movie)} aria-label={`Xem trailer ${movie.title}`}><Play size={19} fill="currentColor" /></button>}
        <div className="poster-caption"><small>{movie.englishTitle}</small><strong>{movie.title}</strong></div>
      </div>
      <div className="movie-info">
        <div className="movie-title-row"><h3><button type="button" onClick={() => onDetails(movie)}>{movie.title}</button></h3>{movie.duration > 0 && <span><Clock3 size={13} />{movie.duration}′</span>}</div>
        <p className="movie-genre">{movie.genre} <span>·</span> {movie.format}</p>
        {showtimes.length > 0 && <>{autoGenerated && <small className="generated-schedule-label card-schedule-label">Lịch nội bộ tự tạo · chưa xác nhận</small>}<div className="showtime-list">{showtimes.slice(0, 4).map((time) => <button type="button" onClick={() => onBook(movie, time)} key={time}>{time}</button>)}{showtimes.length > 4 && <button className="more-times" type="button" onClick={() => onBook(movie, showtimes[4])}>+{showtimes.length - 4}</button>}</div></>}
        {movie.status === 'now'
          ? <button className="notify-button" type="button" onClick={() => onSchedule(movie)}><Ticket size={14} /> Chọn lịch & đặt vé</button>
          : movie.trailerId
            ? <button className="notify-button" type="button" onClick={() => onTrailer(movie)}><Play size={14} /> Xem trailer</button>
            : <button className="notify-button" type="button" onClick={() => onDetails(movie)}><Film size={14} /> Thông tin phim</button>}
      </div>
    </article>
  );
}

function TrailerDialog({ movie, onClose }) {
  return (
    <div className="modal-backdrop trailer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="trailer-modal" role="dialog" aria-modal="true" aria-labelledby="trailer-title">
        <div className="trailer-modal-header"><div><span className="section-kicker">TRAILER CHÍNH THỨC</span><h2 id="trailer-title">{movie.title}</h2></div><button className="modal-close" onClick={onClose} type="button" aria-label="Đóng trailer"><X size={20} /></button></div>
        {movie.trailerId ? <iframe src={`https://www.youtube-nocookie.com/embed/${movie.trailerId}?autoplay=1&rel=0`} title={`Trailer ${movie.title}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <div className="trailer-unavailable">Trailer chưa có sẵn.</div>}
      </section>
    </div>
  );
}

function BookingScheduleDialog({ selection, cinemaList, onClose, onConfirm }) {
  const [cinemaId, setCinemaId] = useState(selection.cinemaId);
  const [theaterId, setTheaterId] = useState(selection.theaterId);
  const [date, setDate] = useState(selection.date);
  const [time, setTime] = useState(selection.time);
  const [stage, setStage] = useState(selection.time ? 'confirm' : 'schedule');
  const [availability, setAvailability] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const movie = selection.movie;
  const location = cinemaLocations.find((item) => item.provinceId === cinemaId);
  const theater = location?.theaters.find((item) => item.id === theaterId) ?? location?.theaters[0];
  const selectedDate = showDates.find((item) => item.key === date);
  const showtimes = getMovieShowtimes(movie, cinemaId, date, theater?.id);
  const autoGenerated = isAutoGeneratedShowtime(movie, date, cinemaId, theater?.id);
  const dateLabel = formatHanoiDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  useEffect(() => {
    let active = true;
    setAvailability({});
    setLoadError('');
    if (!showtimes.length) {
      setLoading(false);
      return undefined;
    }
    const params = new URLSearchParams({ movieId: movie.id, cinemaId, theaterId: theater?.id ?? '', date });
    setLoading(true);
    apiRequest(`/api/bookings/availability?${params}`)
      .then((result) => {
        if (active) setAvailability(Object.fromEntries(result.items.map((item) => [item.time, item.availableSeats])));
      })
      .catch((requestError) => { if (active) setLoadError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [cinemaId, date, movie.id, showtimes.join(','), theater?.id]);

  function chooseCinema(nextCinemaId, nextTheaterId = '') {
    const nextLocation = cinemaLocations.find((item) => item.provinceId === nextCinemaId);
    setCinemaId(nextCinemaId);
    setTheaterId(nextTheaterId || nextLocation?.theaters[0]?.id || '');
    setTime('');
    setStage('schedule');
  }

  function confirm() {
    onConfirm({ movie, cinemaId, theaterId: theater?.id, date, time });
  }

  const cinemaName = theater?.name ?? cinemaList.find((item) => item.id === cinemaId)?.name ?? '';

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="booking-modal booking-schedule-modal" role="dialog" aria-modal="true" aria-labelledby="schedule-dialog-title">
        <div className="modal-header"><div><span className="section-kicker">VIBE CINEMAS · ĐẶT VÉ</span><h2 id="schedule-dialog-title">{stage === 'confirm' ? 'Xác nhận suất chiếu' : 'Chọn ngày và suất chiếu'}</h2></div><button className="modal-close" onClick={onClose} type="button" aria-label="Đóng"><X size={20} /></button></div>
        <div className="booking-schedule-content">
          <div className="booking-schedule-movie"><img src={movie.image} alt="" /><div><strong>{movie.title}</strong><span>{movie.format} · {movie.duration} phút · {movie.age}</span></div></div>
          {stage === 'schedule' ? <>
            <label className="booking-cinema-field"><span>RẠP</span><CinemaPicker cinemas={cinemaList} provinceId={cinemaId} theaterId={theater?.id ?? ''} onSelect={chooseCinema} compact /></label>
            <div className="booking-date-heading"><strong>Chọn ngày xem</strong><span>{selectedDate?.weekday} · {selectedDate?.day}/{selectedDate?.month}</span></div>
            <div className="date-picker schedule-dates booking-date-options" aria-label="Chọn ngày chiếu">{showDates.map((item) => <button type="button" key={item.key} className={date === item.key ? 'date-option selected' : 'date-option'} onClick={() => { setDate(item.key); setTime(''); }}><span>{item.weekday}</span><strong>{item.day}<small>/{item.month}</small></strong></button>)}</div>
            <div className="booking-time-heading"><strong>Suất chiếu</strong><span>{movie.format || '2D'}</span></div>
            {loading ? <p className="booking-availability-message">Đang kiểm tra số ghế còn...</p>
              : loadError ? <p className="booking-availability-error" role="alert">{loadError}</p>
                : showtimes.length ? <><div className="booking-time-list">{showtimes.map((item) => {
                  const available = availability[item];
                  const soldOut = available === 0;
                  return <button type="button" key={item} disabled={loading || loadError !== '' || available === undefined || soldOut} className={time === item ? 'selected' : ''} onClick={() => { setTime(item); setStage('confirm'); }}><strong>{item}</strong><span>{available === undefined ? 'Đang tải' : soldOut ? 'Hết chỗ' : `${available} ghế trống`}</span></button>;
                })}</div>{autoGenerated && <p className="generated-schedule-label">Lịch nội bộ tự tạo · chưa được rạp xác nhận</p>}</> : <p className="booking-availability-message">Chưa có lịch nội bộ tại rạp này vào ngày đã chọn.</p>}
            <p className="booking-schedule-note">{autoGenerated ? 'Đây là lịch Vibe tự tạo để mô phỏng lựa chọn suất; chưa được rạp xác nhận.' : 'Lịch này được quản trị viên Vibe nhập.'} Vé được phát hành sau khi Admin đối soát thanh toán.</p>
          </> : <>
            <div className="booking-confirm-details">
              <p><span>Rạp</span><strong>{cinemaName}</strong></p>
              <p><span>Ngày chiếu</span><strong>{dateLabel}</strong></p>
              <p><span>Suất chiếu</span><strong>{time} · {movie.format}</strong></p>
              <p><span>Trạng thái</span><strong>Chờ bạn chọn ghế</strong></p>
            </div>
            <p className="booking-schedule-note">{autoGenerated ? 'Lịch này do Vibe tự tạo và chưa được rạp xác nhận.' : 'Lịch này được quản trị viên Vibe nhập.'} Bạn sẽ chọn ghế và combo ở bước tiếp theo. Giữ ghế tối đa 15 phút; Admin xác nhận vé sau khi đối soát thanh toán.</p>
          </>}
        </div>
        <div className="booking-footer"><div className="booking-total"><span>{stage === 'confirm' ? 'Suất chiếu đã chọn' : 'Rạp đang chọn'}</span><strong>{stage === 'confirm' ? time : cinemaName}</strong></div><div className="booking-actions">
          {stage === 'confirm' && <button className="back-step" type="button" onClick={() => setStage('schedule')}><ArrowLeft size={16} /> Đổi suất</button>}
          {stage === 'confirm' && <button className="primary-button" type="button" onClick={confirm}>Chọn ghế <ArrowRight size={16} /></button>}
        </div></div>
      </section>
    </div>
  );
}

function PaymentMethodPicker({ payment, onChange }) {
  return (
    <fieldset className="payment-method-group">
      <legend>PHƯƠNG THỨC THANH TOÁN</legend>
      <div className="payment-options-grid">
        {paymentMethods.map((method) => <label className={`payment-option ${payment === method.id ? 'is-selected' : ''} ${method.available ? '' : 'is-unavailable'}`} key={method.id}>
          <input type="radio" name="payment" value={method.id} checked={payment === method.id} disabled={!method.available} onChange={() => onChange(method.id)} />
          <span className={`payment-logo payment-logo-${method.logo}`}>
            {method.logo === 'qr' ? <QrCode size={21} /> : method.logo === 'card' ? <CreditCard size={22} /> : method.logoText}
          </span>
          <span className="payment-option-copy"><strong>{method.label}</strong>{method.detail && <small>{method.detail}</small>}{!method.available && <small>Sắp hỗ trợ</small>}</span>
        </label>)}
      </div>
    </fieldset>
  );
}

function BookingPaymentConfirmation({ order, movie, time, seats, remainingSeconds, saving, error, onCancelPayment, onConfirmPayment, onComplete }) {
  const method = paymentMethods.find((item) => item.id === order.paymentMethod);
  const countdown = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`;

  if (order.status === 'confirmed' && order.ticket) {
    return <div className="booking-payment-confirmation">
      <h3>Đặt vé thành công</h3>
      <p>{movie.title} · {time} · Ghế {seats.join(', ')}</p>
      <div className="payment-order-details">
        <div><span>Mã đặt vé</span><strong>{order.reference}</strong></div>
        <div><span>Giá trị đơn</span><strong>{Number(order.total || 0).toLocaleString('vi-VN')}đ</strong></div>
      </div>
      {order.ticket.qrDataUrl && <div className="payment-code-panel">
        <strong>Vé QR · {order.reference}</strong>
        <img className="ticket-qr-image" src={order.ticket.qrDataUrl} alt={`Mã QR vé ${order.reference}`} />
        <a className="primary-button ticket-download" href={order.ticket.qrDataUrl} download={`vibe-ticket-${order.reference}.png`}>Tải vé QR</a>
        <p>Quét mã để xem thông tin vé.</p>
      </div>}
      <p>Voucher {order.offerCode} giảm 100% đã được áp dụng. Đặt vé thành công; vé được lưu trong lịch sử đặt vé.</p>
      <button className="primary-button" onClick={() => onComplete(order)} type="button">Hoàn tất</button>
    </div>;
  }

  if (order.status === 'cancelled') {
    return <div className="booking-payment-confirmation">
      <h3>Bạn đã từ chối đặt vé</h3>
      <p>Yêu cầu đặt vé đã được hủy và ghế đã được mở lại.</p>
      <button className="primary-button" onClick={() => onComplete(order)} type="button">Hoàn tất</button>
    </div>;
  }

  if (order.paymentStatus === 'awaiting-admin-review') {
    return <div className="booking-payment-confirmation">
      <h3>Yêu cầu đang được xử lý</h3>
      <p>Admin sẽ đối soát thanh toán. Sau khi được duyệt, đơn sẽ hiển thị “Đặt vé thành công” trong Lịch sử đặt vé.</p>
      <div className="payment-order-details">
        <div><span>Mã yêu cầu</span><strong>{order.reference}</strong></div>
        <div><span>Số tiền</span><strong>{Number(order.total || 0).toLocaleString('vi-VN')}đ</strong></div>
      </div>
      {order.ticket?.qrDataUrl && <div className="payment-code-panel">
        <strong>Mã vé · {order.reference}</strong>
        <img className="ticket-qr-image" src={order.ticket.qrDataUrl} alt={`Mã QR vé ${order.reference}`} />
        <a className="primary-button ticket-download" href={order.ticket.qrDataUrl} download={`vibe-ticket-${order.reference}.svg`}>Tải mã QR</a>
      </div>}
      <button className="primary-button" onClick={() => onComplete(order)} type="button">Đóng</button>
    </div>;
  }

  return <div className="booking-payment-confirmation">
    <h3>{method?.id === 'momo' ? 'Thanh toán MoMo' : `Thanh toán ${method?.label ?? ''}`}</h3>
    <p>{movie.title} · {time} · Ghế {seats.join(', ')}</p>
    <div className="payment-order-details">
      <div><span>Mã yêu cầu</span><strong>{order.reference}</strong></div>
      <div><span>Phương thức</span><strong>{method?.label ?? 'Chưa xác định'}</strong></div>
      <div><span>Số tiền cần thanh toán</span><strong>{Number(order.total || 0).toLocaleString('vi-VN')}đ</strong></div>
    </div>
    {order.ticket?.qrDataUrl && <div className="payment-code-panel">
      <strong>Mã vé · {order.reference}</strong>
      <img className="ticket-qr-image" src={order.ticket.qrDataUrl} alt={`Mã QR vé ${order.reference}`} />
      <a className="primary-button ticket-download" href={order.ticket.qrDataUrl} download={`vibe-ticket-${order.reference}.svg`}>Tải mã QR</a>
    </div>}
    <div className="payment-code-panel">
      <strong>{remainingSeconds > 0 ? `Thời gian giữ ghế còn ${countdown}` : 'Đã hết thời gian giữ ghế'}</strong>
      {remainingSeconds > 0 && method?.image
        ? <div className="payment-code-image-wrap">
          <img className="payment-code-image" src={method.image} alt={`Mã thanh toán ${method.label}`} />
          {method.id === 'momo' && <span className="payment-code-brand-momo" aria-label="MoMo">MoMo</span>}
        </div>
        : <p className="payment-expired-message">{remainingSeconds > 0 ? 'Phương thức này chưa có mã thanh toán. Vui lòng liên hệ Admin.' : 'Vui lòng tạo yêu cầu giữ chỗ mới để tiếp tục.'}</p>}
    </div>
    {remainingSeconds > 0 && method?.image && <div className="booking-manual-note">Đây là QR tĩnh, không tự điền số tiền hoặc mã đơn. Hãy thanh toán đúng {Number(order.total || 0).toLocaleString('vi-VN')}đ, nhập mã {order.reference} nếu ứng dụng yêu cầu và chờ Admin đối soát.</div>}
    {error && <p className="auth-error" role="alert">{error}</p>}
    <div className="payment-confirmation-actions">
      <button className="payment-cancel-button" onClick={() => onCancelPayment(order)} type="button" disabled={saving || remainingSeconds === 0}>{saving ? 'Đang xử lý...' : 'Hủy thanh toán'}</button>
      <button className="primary-button" onClick={() => onConfirmPayment(order)} type="button" disabled={saving || remainingSeconds === 0}>{saving ? 'Đang xử lý...' : 'Xác nhận thanh toán'}</button>
    </div>
  </div>;
}

function PaymentResultDialog({ booking, loading, paymentError, isAuthenticated, onClose, onRequireAuth }) {
  const isPaid = booking?.status === 'confirmed' && booking.paymentStatus === 'paid' && booking.ticket;
  const isReview = booking?.status === 'payment-review';
  const isFailed = booking?.status === 'payment-failed' || booking?.status === 'expired';
  const message = booking?.error
    ? booking.error
    : isPaid
      ? 'Thanh toán thành công. Vé QR đã được phát hành.'
      : isReview
        ? 'Cổng đã ghi nhận thanh toán sau khi hết hạn giữ ghế. Vui lòng liên hệ Admin để được hỗ trợ.'
        : isFailed
          ? 'Thanh toán không thành công hoặc đơn đã hết thời gian giữ ghế.'
          : paymentError
            ? 'Không xác minh được kết quả chuyển hướng. Hệ thống đang kiểm tra trạng thái giao dịch.'
            : 'Đang chờ cổng thanh toán xác nhận giao dịch.';

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="booking-modal payment-result-modal" role="dialog" aria-modal="true" aria-labelledby="payment-result-title">
        <div className="modal-header"><div><span className="section-kicker">VIBE CINEMAS · THANH TOÁN</span><h2 id="payment-result-title">{isPaid ? 'Vé điện tử của bạn' : 'Trạng thái thanh toán'}</h2></div><button className="modal-close" onClick={onClose} type="button" aria-label="Đóng"><X size={20} /></button></div>
        <div className="booking-payment-confirmation">
          <p role={booking?.error ? 'alert' : 'status'}>{message}</p>
          {!booking && loading && <p>Đang tải trạng thái đơn...</p>}
          {booking?.reference && <div className="payment-order-details">
            <div><span>Mã đơn</span><strong>{booking.reference}</strong></div>
            <div><span>Phim</span><strong>{booking.movieTitle}</strong></div>
            <div><span>Rạp · suất</span><strong>{booking.cinemaName} · {booking.date} {booking.time}</strong></div>
            <div><span>Ghế</span><strong>{booking.seats?.join(', ')}</strong></div>
            <div><span>Tổng tiền</span><strong>{Number(booking.total || 0).toLocaleString('vi-VN')}đ</strong></div>
          </div>}
          {isPaid && <div className="payment-code-panel">
            <strong>Vé QR · {booking.reference}</strong>
            <img className="ticket-qr-image" src={booking.ticket.qrDataUrl} alt={`Mã QR vé ${booking.reference}`} />
            <a className="primary-button ticket-download" href={booking.ticket.qrDataUrl} download={`vibe-ticket-${booking.reference}.png`}>Tải vé QR</a>
          </div>}
          {!isAuthenticated && booking?.error && <button className="primary-button" type="button" onClick={onRequireAuth}>Đăng nhập</button>}
          <button className="back-step" type="button" onClick={onClose}>Đóng</button>
        </div>
      </section>
    </div>
  );
}

function bookingHistoryStatusLabel(booking) {
  if (booking.status === 'confirmed') return 'Đặt vé thành công';
  if (booking.paymentStatus === 'awaiting-admin-review') return 'Yêu cầu đang được xử lý · chờ Admin duyệt';
  return ({
    'pending-manual-confirmation': 'Chờ xác nhận thanh toán',
    'pending-payment': 'Đang chờ cổng thanh toán',
    'payment-failed': 'Thanh toán thất bại',
    'payment-review': 'Đã thanh toán · cần Admin hỗ trợ',
    cancelled: 'Đã từ chối đặt vé',
    expired: 'Đơn đã hết hạn',
  })[booking.status] ?? 'Đang xử lý';
}

function MyTicketsDialog({ movieList, onClose }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);

  useEffect(() => {
    let active = true;
    let timer;
    const refreshHistory = async () => {
      try {
        const result = await apiRequest('/api/bookings/mine');
        if (active) {
          setTickets(result.items.map((booking) => ({
            ...booking,
            ticket: booking.ticketCode
              ? { code: booking.ticketCode, qrDataUrl: createTicketQrDataUrl(booking.ticketCode) }
              : null,
          })));
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) {
          setLoading(false);
          timer = window.setTimeout(refreshHistory, 5000);
        }
      }
    };
    refreshHistory();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="booking-modal my-tickets-modal" role="dialog" aria-modal="true" aria-labelledby="my-tickets-title">
        <div className="modal-header"><div><span className="section-kicker">VIBE CINEMAS · LỊCH SỬ ĐẶT VÉ</span><h2 id="my-tickets-title">Lịch sử đặt vé</h2></div><button className="modal-close" onClick={onClose} type="button" aria-label="Đóng"><X size={20} /></button></div>
        <div className="my-tickets-content">
          {loading ? <p>Đang tải lịch sử đặt vé...</p>
            : error ? <p className="booking-availability-error" role="alert">{error}</p>
              : tickets.length ? tickets.map((booking) => {
                const movie = movieList.find((item) => item.title === booking.movieTitle);
                const isConfirmed = booking.status === 'confirmed';
                return <article className="my-ticket-card" key={booking.reference}>
                  <button className="my-ticket-card-main" type="button" onClick={() => setSelectedTicket(booking)} aria-label={`Xem chi tiết vé ${booking.reference}`}>
                    {movie?.image
                      ? <img className="my-ticket-poster" src={movie.image} alt="" referrerPolicy="no-referrer" />
                      : <span className="my-ticket-poster my-ticket-poster-placeholder"><Film size={22} /></span>}
                    <span className="my-ticket-info">
                      <strong>{booking.movieTitle}</strong>
                      <span className={`my-ticket-status ${isConfirmed ? 'is-confirmed' : ''}`}>{bookingHistoryStatusLabel(booking)}</span>
                      <span>{booking.cinemaName} · Phòng chiếu</span>
                      <span>{booking.date} · {booking.time}</span>
                      <span>Ghế: {booking.seats.join(', ')}</span>
                      <b>{Number(booking.total).toLocaleString('vi-VN')}đ</b>
                    </span>
                  </button>
                  {booking.ticket?.qrDataUrl && <button className="ticket-qr-open" type="button" onClick={() => setSelectedTicket(booking)} aria-label={`Xem mã QR vé ${booking.reference}`}><img className="ticket-qr-image" src={booking.ticket.qrDataUrl} alt={`Mã QR vé ${booking.reference}`} /></button>}
                  <button className="my-ticket-detail-button" type="button" onClick={() => setSelectedTicket(booking)}>Chi tiết vé <ArrowRight size={14} /></button>
                </article>;
              })
                : <p>Bạn chưa có đơn đặt vé nào.</p>}
        </div>
      </section>
      {selectedTicket && <div className="modal-backdrop ticket-detail-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedTicket(null); }}>
        <section className="ticket-detail-modal" role="dialog" aria-modal="true" aria-labelledby="ticket-detail-title">
          <button className="modal-close" type="button" onClick={() => setSelectedTicket(null)} aria-label="Đóng chi tiết vé"><X size={20} /></button>
          <header className="ticket-detail-success">
            <span className="ticket-detail-check"><Check size={25} /></span>
            <h2 id="ticket-detail-title">{selectedTicket.status === 'confirmed' ? 'Đặt vé thành công!' : bookingHistoryStatusLabel(selectedTicket)}</h2>
            {selectedTicket.status === 'confirmed' && <p>Cảm ơn bạn đã sử dụng Vibe Cinemas</p>}
            <small>Mã đơn: <b>{selectedTicket.reference}</b></small>
          </header>
          <div className="ticket-detail-content">
            <div className="ticket-detail-movie">
              {movieList.find((item) => item.title === selectedTicket.movieTitle)?.image
                ? <img src={movieList.find((item) => item.title === selectedTicket.movieTitle).image} alt="" referrerPolicy="no-referrer" />
                : <span className="ticket-detail-poster-placeholder"><Film size={24} /></span>}
              <div><small>VÉ XEM PHIM</small><strong>{selectedTicket.movieTitle}</strong><span><MapPin size={13} /> {selectedTicket.cinemaName} · Phòng chiếu</span><span><Clock3 size={13} /> {selectedTicket.date} · {selectedTicket.time}</span></div>
            </div>
            <div className="ticket-detail-seats"><span>Ghế đã đặt</span><strong>{selectedTicket.seats.join(', ')}</strong></div>
            <div className="ticket-detail-summary">
              {selectedTicket.seatTypes?.map((seat) => <div key={seat.label}><span>{seat.label} × {seat.quantity}</span><b>{Number(seat.total).toLocaleString('vi-VN')}đ</b></div>)}
              {selectedTicket.addOns?.map((item) => {
                const addOn = addOns.find((entry) => entry.id === item.id);
                return <div key={item.id}><span>{addOn?.name ?? item.id} × {item.quantity}</span><b>{(Number(addOn?.price || 0) * Number(item.quantity || 1)).toLocaleString('vi-VN')}đ</b></div>;
              })}
              {Number(selectedTicket.discount) > 0 && <div><span>Ưu đãi{selectedTicket.offerCode ? ` · ${selectedTicket.offerCode}` : ''}</span><b>-{Number(selectedTicket.discount).toLocaleString('vi-VN')}đ</b></div>}
              <div><span>Phương thức thanh toán</span><b>{paymentMethodLabel(selectedTicket.paymentMethod)}</b></div>
              <div className="ticket-detail-total"><span>Tổng đã thanh toán</span><strong>{Number(selectedTicket.total).toLocaleString('vi-VN')}đ</strong></div>
            </div>
            {selectedTicket.ticket?.qrDataUrl && <div className="ticket-detail-qr"><img className="ticket-qr-image" src={selectedTicket.ticket.qrDataUrl} alt={`Mã QR vé ${selectedTicket.reference}`} /><p>Đưa mã này cho nhân viên soát vé</p></div>}
          </div>
          <div className="ticket-detail-actions">
            <button className="back-step" type="button" onClick={() => setSelectedTicket(null)}>Về trang chủ</button>
            {selectedTicket.ticket?.qrDataUrl
              ? <a className="primary-button" href={selectedTicket.ticket.qrDataUrl} download={`vibe-ticket-${selectedTicket.reference}.png`}>Tải vé QR</a>
              : <button className="primary-button" type="button" onClick={() => setSelectedTicket(null)}>Đóng</button>}
          </div>
        </section>
      </div>}
    </div>
  );
}

function BookingDialog({ booking, date, offers, onClose, onRequireAuth, onComplete }) {
  const [step, setStep] = useState(0);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [payment, setPayment] = useState('qr');
  const [phone, setPhone] = useState('');
  const [offerCode, setOfferCode] = useState('');
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [offerMessage, setOfferMessage] = useState('');
  const [reservedSeats, setReservedSeats] = useState([]);
  const [seatLoading, setSeatLoading] = useState(true);
  const [seatLoadError, setSeatLoadError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [saving, setSaving] = useState(false);
  const [order, setOrder] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const selectedDateLabel = formatHanoiDate(date, { weekday: 'long', day: 'numeric', month: 'long' });
  const ticketTotal = selectedSeats.reduce((sum, seat) => {
    const position = getSeatPosition(seat);
    if (!position) return sum;
    return sum + (position.row === 'E' ? 115000 : position.row === 'F' && position.position >= 4 ? 110000 : 95000);
  }, 0);
  const addOnTotal = selectedAddOns.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const subtotal = ticketTotal + addOnTotal;
  const discount = appliedOffer ? Math.round(subtotal * (Number(appliedOffer.discount) || 0) / 100) : 0;
  const total = subtotal - discount;

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ movieId: booking.movie.id, cinemaId: booking.cinemaId, theaterId: booking.theaterId, date, time: booking.time });
    setSeatLoading(true);
    setSeatLoadError('');
    apiRequest(`/api/bookings/seats?${params}`)
      .then((result) => { if (active) setReservedSeats(result.reservedSeats); })
      .catch((requestError) => { if (active) setSeatLoadError(requestError.message); })
      .finally(() => { if (active) setSeatLoading(false); });
    return () => { active = false; };
  }, [booking.cinemaId, booking.movie.id, booking.theaterId, booking.time, date]);

  useEffect(() => {
    if (!order?.expiresAt) return undefined;
    const updateRemaining = () => setRemainingSeconds(Math.max(0, Math.ceil((Date.parse(order.expiresAt) - Date.now()) / 1000)));
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [order?.expiresAt]);

  function toggleSeat(seat) {
    if (reservedSeats.includes(seat)) return;
    if (selectedSeats.includes(seat)) {
      setSelectedSeats((current) => current.filter((value) => value !== seat));
      setBookingError('');
      return;
    }
    if (selectedSeats.length >= 8) {
      setBookingError('Mỗi lượt đặt tối đa 8 ghế.');
      return;
    }
    setSelectedSeats((current) => [...current, seat]);
    setBookingError('');
  }

  function changeAddon(addon, change) {
    setSelectedAddOns((current) => {
      const currentItem = current.find((item) => item.id === addon.id);
      if (!currentItem && change > 0) return [...current, { ...addon, quantity: 1 }];
      return current.map((item) => item.id === addon.id ? { ...item, quantity: Math.max(0, Math.min(5, item.quantity + change)) } : item).filter((item) => item.quantity > 0);
    });
  }

  function applyOffer() {
    const normalizedCode = offerCode.trim().toUpperCase();
    const match = offers.find((offer) => offer.code?.trim().toUpperCase() === normalizedCode);
    if (!normalizedCode || !match) {
      setAppliedOffer(null);
      setOfferMessage('Mã ưu đãi Vibe không hợp lệ.');
      return;
    }
    setAppliedOffer(match);
    setOfferCode(normalizedCode);
    setOfferMessage(`Đã áp dụng ưu đãi giảm ${match.discount}%.`);
  }

  async function continueBooking() {
    if (step === 0 && selectedSeats.length === 0) return;
    if (step < 2) {
      setStep((current) => current + 1);
      return;
    }
    if (!phone.trim()) {
      setBookingError('Vui lòng nhập số điện thoại liên hệ.');
      return;
    }
    setSaving(true);
    setBookingError('');
    try {
      const result = await apiRequest('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          movieId: booking.movie.id,
          cinemaId: booking.cinemaId,
          theaterId: booking.theaterId,
          date,
          time: booking.time,
          seats: selectedSeats,
          addOns: selectedAddOns.map(({ id, quantity }) => ({ id, quantity })),
          paymentMethod: payment,
          phone,
          offerCode: appliedOffer?.code ?? '',
        }),
      });
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      setOrder(result.booking);
    } catch (requestError) {
      setBookingError(requestError.message);
      if (requestError.message.includes('đăng nhập')) onRequireAuth();
      if (requestError.message.includes('ghế')) {
        const params = new URLSearchParams({ movieId: booking.movie.id, cinemaId: booking.cinemaId, theaterId: booking.theaterId, date, time: booking.time });
        apiRequest(`/api/bookings/seats?${params}`).then((result) => setReservedSeats(result.reservedSeats)).catch((seatError) => setSeatLoadError(seatError.message));
      }
    } finally {
      setSaving(false);
    }
  }

  async function respondToPayment(action) {
    if (!order) return;
    setSaving(true);
    setBookingError('');
    try {
      const result = await apiRequest(`/api/bookings/${order.id}/${action}`, { method: 'POST' });
      if (action === 'confirm-payment') setOrder(result.booking);
      else onComplete(result.booking);
    } catch (requestError) {
      setBookingError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const steps = ['Chọn ghế', 'Bắp nước', 'Thông tin & đặt chỗ'];

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <div className="modal-header"><div><span className="section-kicker">VIBE CINEMAS · ĐẶT VÉ</span><h2 id="booking-title">{order?.status === 'confirmed' ? 'Đặt vé thành công' : order ? 'Thanh toán đặt chỗ' : 'Chọn ghế của bạn'}</h2></div><button className="modal-close" onClick={onClose} type="button" aria-label="Đóng"><X size={20} /></button></div>
        {order ? <BookingPaymentConfirmation order={order} movie={booking.movie} time={booking.time} seats={selectedSeats} remainingSeconds={remainingSeconds} saving={saving} error={bookingError} onCancelPayment={() => respondToPayment('cancel')} onConfirmPayment={() => respondToPayment('confirm-payment')} onComplete={onComplete} /> : <>
          <div className="booking-movie-line"><div className="booking-thumb"><img src={booking.movie.image} alt="" /></div><div><strong>{booking.movie.title}</strong><span>{booking.movie.format} · {booking.movie.duration} phút</span><small>{booking.cinemaName} <i /> {selectedDateLabel} · {booking.time}</small></div><span className="booking-age">{booking.movie.age}</span></div>
          <div className="booking-steps">{steps.map((label, index) => <div className={`booking-step ${step === index ? 'current' : ''} ${step > index ? 'done' : ''}`} key={label}><span>{step > index ? <Check size={13} /> : `0${index + 1}`}</span>{label}</div>)}</div>
          <div className="booking-body">
            {step === 0 && <div className="seat-step">{seatLoading ? <div className="admin-empty">Đang tải sơ đồ ghế...</div> : seatLoadError ? <p className="booking-availability-error" role="alert">{seatLoadError}</p> : <>
              <div className="screen-label">MÀN ẢNH</div><div className="screen-curve" />
              <div className="seat-grid" aria-label="Sơ đồ ghế">
                {seatRows.map((row) => <div className="seat-row" key={row}>
                  <span className="seat-row-label" aria-label={`Hàng ${row}`}>{row}</span>
                  {seatNumbers.map((number) => {
                    const seat = getSeatId(row, number);
                    const isBooked = reservedSeats.includes(seat);
                    const isSelected = selectedSeats.includes(seat);
                    return <button type="button" key={seat} aria-label={`Ghế ${seat}${isBooked ? ', đã đặt' : ''}`} disabled={isBooked || seatLoading || Boolean(seatLoadError)} className={`seat ${isBooked ? 'reserved' : ''} ${isSelected ? 'chosen' : ''} ${row === 'E' ? 'vip' : ''} ${row === 'F' && number >= 4 ? 'couple' : ''}`} onClick={() => toggleSeat(seat)}>{seat}</button>;
                  })}
                  <span className="seat-row-label">{row}</span>
                </div>)}
              </div>
              <div className="seat-legend"><span><i className="legend-available" /> Còn trống</span><span><i className="legend-chosen" /> Đang chọn</span><span><i className="legend-reserved" /> Đã đặt</span></div>
              <div className="seat-types"><span>Ghế thường <b>95.000đ</b></span><span>Ghế VIP <b>115.000đ</b></span><span>Sweetbox <b>220.000đ / cặp</b></span></div>
            </>}</div>}
            {step === 1 && <div className="addon-step"><div className="step-intro"><Popcorn size={18} /><div><strong>Phim hay phải có bắp nước</strong><span>Chọn số lượng combo muốn thêm vào đơn.</span></div></div>{addOns.map((addon) => { const selected = selectedAddOns.find((item) => item.id === addon.id); const quantity = selected?.quantity ?? 0; return <div className={`addon-item ${quantity ? 'is-added' : ''}`} key={addon.id}><span className="addon-emoji">{addon.icon}</span><span className="addon-name"><strong>{addon.name}</strong><small>{addon.detail}</small></span><b>{addon.price.toLocaleString('vi-VN')}đ</b><div className="addon-quantity"><button type="button" aria-label={`Giảm ${addon.name}`} disabled={!quantity} onClick={() => changeAddon(addon, -1)}><Minus size={13} /></button><span>{quantity}</span><button type="button" aria-label={`Tăng ${addon.name}`} disabled={quantity >= 5} onClick={() => changeAddon(addon, 1)}><Plus size={13} /></button></div></div>; })}</div>}
            {step === 2 && <div className="payment-step">
              <div className="step-intro"><CreditCard size={18} /><div><strong>Thông tin liên hệ và thanh toán</strong><span>Đơn đặt vé được xác nhận sau khi Admin đối soát thanh toán.</span></div></div>
              <label className="booking-phone-field"><span>SỐ ĐIỆN THOẠI LIÊN HỆ</span><input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Ví dụ: 09xxxxxxxx" autoComplete="tel" /></label>
              <div className="booking-promo"><label htmlFor="vibe-promo-code">MÃ ƯU ĐÃI VIBE</label><div><input id="vibe-promo-code" value={offerCode} onChange={(event) => { setOfferCode(event.target.value); setAppliedOffer(null); setOfferMessage(''); }} placeholder="Nhập mã ưu đãi" /><button type="button" onClick={applyOffer}>Áp dụng</button></div>{offerMessage && <small className={appliedOffer ? 'success-text' : 'error-text'}>{offerMessage}</small>}</div>
              {total === 0
                ? <div className="booking-manual-note">Voucher giảm 100% đã được áp dụng. Đơn đặt vé sẽ được xác nhận ngay khi bạn nhấn “Đặt vé”.</div>
                : <><PaymentMethodPicker payment={payment} onChange={setPayment} />
                  <div className="booking-manual-note">Thanh toán bằng mã QR/wallet tĩnh; nhập mã yêu cầu nếu ứng dụng cần và nhấn “Xác nhận thanh toán” để gửi Admin đối soát.</div></>}
              <div className="order-summary"><div><span>Vé xem phim · {selectedSeats.join(', ')}</span><b>{ticketTotal.toLocaleString('vi-VN')}đ</b></div>{selectedAddOns.map((item) => <div key={item.id}><span>{item.name} × {item.quantity}</span><b>{(item.price * item.quantity).toLocaleString('vi-VN')}đ</b></div>)}{appliedOffer && <div><span>Mã {appliedOffer.code} · giảm {appliedOffer.discount}%</span><b>-{discount.toLocaleString('vi-VN')}đ</b></div>}<div className="summary-total"><strong>Tạm tính sau ưu đãi</strong><strong>{total.toLocaleString('vi-VN')}đ</strong></div></div>
            </div>}
            {bookingError && <p className="auth-error" role="alert">{bookingError}</p>}
          </div>
          <div className="booking-footer"><div className="booking-total"><span>{step === 2 ? 'Tạm tính' : 'Tổng tạm tính'}</span><strong>{total.toLocaleString('vi-VN')}đ</strong></div><div className="booking-actions">{step > 0 && <button className="back-step" type="button" onClick={() => setStep((current) => current - 1)} disabled={saving}><ArrowLeft size={16} /> Quay lại</button>}<button className="primary-button" type="button" onClick={continueBooking} disabled={saving || (step === 0 && (selectedSeats.length === 0 || seatLoading || Boolean(seatLoadError)))}>{saving ? 'Đang xử lý...' : step === 2 ? 'Đặt vé' : 'Tiếp tục'} <ArrowRight size={16} /></button></div></div>
        </>}
      </section>
    </div>
  );
}

function TicketReceiptPage({ code }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest(`/api/tickets/${encodeURIComponent(code)}`)
      .then((result) => {
        if (active) setTicket(result.ticket);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [code]);

  const dateLabel = ticket?.date
    ? formatHanoiDate(ticket.date, { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
  const isValid = ticket?.ticketStatus === 'valid';

  return <main className="ticket-receipt-page">
    <article className="ticket-receipt-card" aria-labelledby="ticket-receipt-title">
      {loading
        ? <p className="ticket-receipt-message">Đang tải thông tin vé...</p>
        : error
          ? <p className="ticket-receipt-message" role="alert">{error}</p>
          : ticket && <>
            <header className="ticket-receipt-header">
              <h1 id="ticket-receipt-title">VIBE CINEMAS</h1>
              <p>VÉ ĐIỆN TỬ · {ticket.reference}</p>
              <span className={`ticket-receipt-status ${isValid ? 'is-valid' : 'is-cancelled'}`}>{isValid ? 'VÉ HỢP LỆ' : 'VÉ ĐÃ HỦY'}</span>
            </header>
            <section className="ticket-receipt-movie">
              <span>PHIM</span>
              <h2>{ticket.movieTitle}</h2>
            </section>
            <dl className="ticket-receipt-details">
              <div><dt>Ngày</dt><dd>{dateLabel}</dd></div>
              <div><dt>Suất</dt><dd>{ticket.time}</dd></div>
              <div><dt>Rạp</dt><dd>{ticket.cinemaName}</dd></div>
              <div><dt>Ghế</dt><dd>{ticket.seats?.join(', ')}</dd></div>
            </dl>
            <section className="ticket-receipt-items" aria-label="Chi tiết giá vé">
              {ticket.seatTypes?.map((item) => <div key={item.label}><span>{item.label} × {item.quantity}</span><strong>{Number(item.total).toLocaleString('vi-VN')}đ</strong></div>)}
              {!!ticket.addOns?.length && <div className="ticket-receipt-subheading">BẮP NƯỚC</div>}
              {ticket.addOns?.map((item) => {
                const addon = addOns.find((entry) => entry.id === item.id);
                return <div key={item.id}><span>{addon?.name ?? item.id} × {item.quantity}</span><strong>{((addon?.price ?? 0) * item.quantity).toLocaleString('vi-VN')}đ</strong></div>;
              })}
              <div className="ticket-receipt-divider"><span>Tạm tính</span><strong>{Number(ticket.subtotal ?? 0).toLocaleString('vi-VN')}đ</strong></div>
              {Number(ticket.discount) > 0 && <div><span>Ưu đãi{ticket.offerCode ? ` · ${ticket.offerCode}` : ''}</span><strong>-{Number(ticket.discount).toLocaleString('vi-VN')}đ</strong></div>}
              <div className="ticket-receipt-total"><span>TỔNG CỘNG</span><strong>{Number(ticket.total ?? 0).toLocaleString('vi-VN')}đ</strong></div>
              <div className="ticket-receipt-payment"><span>Thanh toán</span><strong>{ticket.paymentMethod}</strong></div>
            </section>
            <footer className="ticket-receipt-footer">
              <p>Vui lòng lưu vé để xuất trình tại rạp.</p>
              <strong>Cảm ơn bạn đã đặt vé!</strong>
            </footer>
          </>}
    </article>
  </main>;
}

function ChatbotWidget(props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [messages, setMessages] = useState([
    { id: 'welcome', from: 'bot', text: 'Xin chào! Mình là trợ lý Vibe Cinemas. Bạn cần tìm phim, lịch chiếu hay hướng dẫn đặt vé?' },
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, open]);

  async function sendMessage(value = input) {
    const question = value.trim();
    if (!question || isLoading) return;
    const timestamp = Date.now();
    setMessages((current) => [...current, { id: `${timestamp}-user`, from: 'user', text: question }]);
    setInput('');
    setIsLoading(true);
    try {
      const { reply } = await apiRequest('/api/chatbot', {
        method: 'POST',
        body: JSON.stringify({ message: question, history }),
      });
      setMessages((current) => [...current, { id: `${timestamp}-bot`, from: 'bot', text: reply }]);
      setHistory((current) => {
        const next = [...current, { role: 'user', text: question }, { role: 'model', text: reply }];
        while (next.length > 20 || next.reduce((total, entry) => total + entry.text.length, 0) > 6000) {
          next.splice(0, 2);
        }
        return next;
      });
    } catch (error) {
      setMessages((current) => [...current, { id: `${timestamp}-error`, from: 'bot', text: error.message }]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="chatbot-widget">
      {open && <section className="chatbot-panel" aria-label="Trợ lý Vibe Cinemas" role="dialog">
        <header className="chatbot-header">
          <img className="chatbot-avatar" src="/vibe-chat-avatar.png" alt="" />
          <span className="chatbot-heading"><strong>Vibe Chat</strong><small><i /> Trợ lý trực tuyến</small></span>
          <button type="button" className="chatbot-close" aria-label="Đóng chatbot" onClick={() => setOpen(false)}><X size={18} /></button>
        </header>
        <div className="chatbot-messages" aria-live="polite">
          {messages.map((message) => <div key={message.id} className={`chatbot-message ${message.from === 'user' ? 'from-user' : 'from-bot'}`}>{message.text}</div>)}
          {isLoading && <div className="chatbot-message from-bot chatbot-typing" role="status" aria-label="Đang soạn câu trả lời"><i /><i /><i /></div>}
          <div ref={messagesEndRef} />
        </div>
        {messages.length === 1 && <div className="chatbot-quick-questions" aria-label="Câu hỏi gợi ý">
          {['Phim đang chiếu', 'Lịch chiếu hôm nay', 'Cách đặt vé', 'Hotline'].map((question) => <button key={question} type="button" disabled={isLoading} onClick={() => sendMessage(question)}>{question}</button>)}
        </div>}
        <form className="chatbot-form" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
          <input aria-label="Nhập câu hỏi" placeholder="Nhập câu hỏi của bạn..." value={input} maxLength={2000} onChange={(event) => setInput(event.target.value)} />
          <button type="submit" aria-label="Gửi tin nhắn" disabled={!input.trim() || isLoading}><Send size={17} /></button>
        </form>
        <p className="chatbot-disclaimer">Trợ lý tự động · Cần hỗ trợ trực tiếp? Gọi {props.siteSettings.supportPhone}</p>
      </section>}
      <button className={`chatbot-toggle ${open ? 'is-open' : ''}`} type="button" aria-label={open ? 'Đóng Vibe Chat' : 'Mở Vibe Chat'} aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        {open ? <X size={22} /> : <><MessageCircle size={21} /><span>Chat tư vấn</span></>}
      </button>
    </div>
  );
}

function App() {
  const ticketMatch = window.location.pathname.match(/^\/ticket\/([A-Za-z0-9_-]{16,128})\/?$/);
  return ticketMatch ? <TicketReceiptPage code={ticketMatch[1]} /> : <CinemaApp />;
}

export default App;
