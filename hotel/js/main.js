document.addEventListener("DOMContentLoaded", function () {
	var yearEl = document.getElementById("year");
	if (yearEl) yearEl.textContent = String(new Date().getFullYear());

	var heroVideo = document.querySelector(".hero__video");
	if (heroVideo && heroVideo.paused) {
		var tryPlay = function () { heroVideo.play().catch(function () {}); };
		tryPlay();
		document.addEventListener("click", tryPlay, { once: true });
		document.addEventListener("touchstart", tryPlay, { once: true });
	}

	var observer = new IntersectionObserver(function (entries) {
		entries.forEach(function (entry) {
			if (entry.isIntersecting) {
				// trigger animation
				entry.target.classList.add("in-view");
			} else {
				// reset so it can replay next time
				entry.target.classList.remove("in-view");
			}
		});
	}, { threshold: 0.2 });

	// Observe reveal elements continuously so animations can retrigger
	var revealSelector = ".reveal, .reveal-left, .reveal-right, .reveal-zoom";
	document.querySelectorAll(revealSelector).forEach(function (el) { observer.observe(el); });

	// Header shrink on scroll
	var header = document.querySelector('.site-header');
	if (header) {
		var lastY = 0;
		window.addEventListener('scroll', function () {
			var y = window.scrollY || window.pageYOffset;
			if (y > 20 && !header.classList.contains('is-shrink')) header.classList.add('is-shrink');
			if (y <= 20 && header.classList.contains('is-shrink')) header.classList.remove('is-shrink');
			lastY = y;
		});
	}

	// Parallax hero image/video
	var hero = document.querySelector('.hero');
	var mediaEl = document.querySelector('.hero__video');
	if (hero && mediaEl) {
		hero.classList.add('parallax');
		window.addEventListener('scroll', function () {
			var progress = (window.scrollY || window.pageYOffset) / (window.innerHeight || 1);
			var translateY = Math.min(progress * 20, 20); // up to 20px shift
			mediaEl.style.transform = 'translateY(' + translateY + 'px) scale(1.02)';
		});
	}

	// Count-up numbers on scroll
	var countObserver = new IntersectionObserver(function(entries){
		entries.forEach(function(entry){
			var el = entry.target;
			if (entry.isIntersecting) {
				if (el.__animating) return; // prevent overlapping runs
				el.__animating = true;
				var target = Number(el.getAttribute('data-target') || '0');
				var duration = Number(el.getAttribute('data-duration') || '1200');
				var startValue = 0;
				var startTs = 0;
				var step = function(ts){
					if (!startTs) startTs = ts;
					var progress = Math.min((ts - startTs) / duration, 1);
					var eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
					var current = Math.floor(startValue + (target - startValue) * eased);
					el.textContent = current.toLocaleString();
					if (progress < 1) requestAnimationFrame(step); else el.__animating = false;
				};
				requestAnimationFrame(step);
			} else {
				// reset when leaving viewport so it can replay
				el.__animating = false;
				el.textContent = '0';
			}
		});
	}, { threshold: 0.3 });
	
	document.querySelectorAll('[data-countup]').forEach(function(el){ countObserver.observe(el); });

	// Draggable horizontal scroll for gallery
	var row = document.getElementById('galleryRow');
	if (row) {
		var isDown = false, startX = 0, scrollLeft = 0;
		var start = function(e){
			isDown = true; row.classList.add('dragging');
			startX = (e.pageX || e.touches && e.touches[0].pageX || 0) - row.offsetLeft;
			scrollLeft = row.scrollLeft;
		};
		var move = function(e){
			if (!isDown) return;
			e.preventDefault();
			var x = (e.pageX || e.touches && e.touches[0].pageX || 0) - row.offsetLeft;
			var walk = (x - startX);
			row.scrollLeft = scrollLeft - walk;
		};
		var end = function(){ isDown = false; row.classList.remove('dragging'); };
		row.addEventListener('mousedown', start);
		row.addEventListener('mousemove', move);
		row.addEventListener('mouseleave', end);
		row.addEventListener('mouseup', end);
		row.addEventListener('touchstart', start, {passive:true});
		row.addEventListener('touchmove', move, {passive:false});
		row.addEventListener('touchend', end);
	}


	// Gallery slideshow on hover for elements with data-images
	document.querySelectorAll('.media-card[data-images]').forEach(function(card){
		var list = (card.getAttribute('data-images') || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);
		var img = card.querySelector('img.media');
		if (!img || list.length <= 1) return;
		var i = 0, timer = null;
		var start = function(){
			if (timer) return;
			timer = setInterval(function(){ i = (i + 1) % list.length; img.src = list[i]; }, 700);
		};
		var stop = function(){ if (!timer) return; clearInterval(timer); timer = null; };
		card.addEventListener('mouseenter', start);
		card.addEventListener('mouseleave', function(){ stop(); i = 0; img.src = list[0]; });
	});

	// Gallery slideshow on scroll for elements with data-images
	var galleryObserver = new IntersectionObserver(function(entries) {
		entries.forEach(function(entry) {
			var card = entry.target;
			var img = card.querySelector('img.media');
			var list = (card.getAttribute('data-images') || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean);
			
			if (!img || list.length <= 1) return;

			if (entry.isIntersecting) {
				if (card.__galleryTimer) return; // Already running
				card.__galleryIndex = 0;
				card.__galleryTimer = setInterval(function() {
					card.__galleryIndex = (card.__galleryIndex + 1) % list.length;
					img.src = list[card.__galleryIndex];
				}, 800);
			} else {
				if (card.__galleryTimer) {
					clearInterval(card.__galleryTimer);
					card.__galleryTimer = null;
					img.src = list[0]; // Reset to the first image
				}
			}
		});
	}, { threshold: 0.4 });

	document.querySelectorAll('.media-card[data-images]').forEach(function(card){
		galleryObserver.observe(card);
	});

	// Scroll progress bar
	var sp = document.getElementById('scrollProgress');
	if (sp) {
		var update = function(){
			var scrollTop = window.scrollY || window.pageYOffset;
			var docH = document.documentElement.scrollHeight - window.innerHeight;
			var pct = docH > 0 ? (scrollTop / docH) * 100 : 0;
			sp.style.width = pct + '%';
		};
		update();
		window.addEventListener('scroll', update);
		window.addEventListener('resize', update);
	}

	// Room image carousel functionality
	function initRoomCarousels() {
		const carousels = document.querySelectorAll('.room-card .carousel');
		carousels.forEach(carousel => {
			const imgs = carousel.querySelectorAll('.carousel-img');
			let current = 0;
			const showImg = idx => {
				imgs.forEach((img, i) => img.classList.toggle('active', i === idx));
			};
			carousel.querySelector('.carousel-prev').addEventListener('click', () => {
				current = (current - 1 + imgs.length) % imgs.length;
				showImg(current);
			});
			carousel.querySelector('.carousel-next').addEventListener('click', () => {
				current = (current + 1) % imgs.length;
				showImg(current);
			});
			showImg(current);
		});
	}

	// Booking form functionality
	function initBookingForm() {
		const form = document.getElementById('bookingForm');
		if (!form) return;
		form.addEventListener('submit', function(e) {
			e.preventDefault();
			alert('Thank you for booking! We will contact you soon.');
			form.reset();
		});
	}

	// Testimonials carousel functionality
	function initTestimonialsCarousel() {
		const container = document.querySelector('.testimonials-carousel');
		const leftBtn = document.querySelector('.carousel-btn-left');
		const rightBtn = document.querySelector('.carousel-btn-right');
		if (!container || !leftBtn || !rightBtn) return;
		leftBtn.addEventListener('click', () => {
			container.scrollBy({ left: -340, behavior: 'smooth' });
		});
		rightBtn.addEventListener('click', () => {
			container.scrollBy({ left: 340, behavior: 'smooth' });
		});
	}

	initRoomCarousels();
	initBookingForm();
	initTestimonialsCarousel();
});


