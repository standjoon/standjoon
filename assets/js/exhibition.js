(() => {
	const gallery = document.getElementById("gallery-container");
	const toggle = document.querySelector(".exhibition-toggle");
	const controls = document.querySelector(".exhibition-controls");
	const previous = controls.querySelector("[data-previous]");
	const next = controls.querySelector("[data-next]");
	const position = controls.querySelector(".exhibition-position");
	const cards = Array.from(gallery.querySelectorAll(".gallery-item"));
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	if (!cards.length) return;

	const links = cards.map(card => new URL(card.href));
	let activeIndex = 0;
	let requestedIndex = 0;
	let lastWheelStep = -Infinity;
	let frame = 0;

	function centerOf(card) {
		return card.offsetLeft + card.offsetWidth / 2 - gallery.clientWidth / 2;
	}

	function updatePosition(index) {
		cards[activeIndex].classList.remove("is-centered");
		activeIndex = index;
		cards[activeIndex].classList.add("is-centered");
		previous.disabled = index === 0;
		next.disabled = index === cards.length - 1;
		const text = (index + 1) + " / " + cards.length;
		if (position.textContent !== text) position.textContent = text;
	}

	function saveView(enabled) {
		const url = new URL(window.location.href);
		if (enabled) {
			url.searchParams.set("view", "exhibition");
			url.searchParams.set("project", links[activeIndex].searchParams.get("id"));
		} else {
			url.searchParams.delete("view");
			url.searchParams.delete("project");
		}
		history.replaceState(history.state, "", url);
	}

	function moveTo(index, smooth = true) {
		requestedIndex = Math.max(0, Math.min(index, cards.length - 1));
		gallery.scrollTo({
			left: centerOf(cards[requestedIndex]),
			behavior: smooth && !reducedMotion.matches ? "smooth" : "instant"
		});
	}

	function setMode(enabled, index = 0) {
		gallery.classList.toggle("is-exhibition", enabled);
		toggle.setAttribute("aria-pressed", String(enabled));
		controls.hidden = !enabled;
		cards.forEach((card, i) => {
			const link = new URL(links[i]);
			if (enabled) link.searchParams.set("view", "exhibition");
			card.href = link.href;
		});
		if (enabled) {
			updatePosition(index);
			moveTo(index, false);
		} else {
			cards[activeIndex].classList.remove("is-centered");
			gallery.scrollLeft = 0;
		}
		saveView(enabled);
	}

	toggle.hidden = false;
	toggle.addEventListener("click", () => setMode(!gallery.classList.contains("is-exhibition"), activeIndex));
	previous.addEventListener("click", () => moveTo(requestedIndex - 1));
	next.addEventListener("click", () => moveTo(requestedIndex + 1));

	gallery.addEventListener("scroll", () => {
		if (frame || !gallery.classList.contains("is-exhibition")) return;
		frame = requestAnimationFrame(() => {
			frame = 0;
			if (!gallery.classList.contains("is-exhibition")) return;
			const nearest = cards.reduce((best, card, index) => {
				return Math.abs(centerOf(card) - gallery.scrollLeft) <
					Math.abs(centerOf(cards[best]) - gallery.scrollLeft) ? index : best;
			}, 0);
			if (nearest !== activeIndex) {
				updatePosition(nearest);
				saveView(true);
			}
			if (performance.now() - lastWheelStep > 380) requestedIndex = nearest;
		});
	}, { passive: true });

	gallery.addEventListener("wheel", event => {
		if (!gallery.classList.contains("is-exhibition") || event.ctrlKey ||
			Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
		const direction = Math.sign(event.deltaY);
		const now = performance.now();
		if (now - lastWheelStep < 380) {
			event.preventDefault();
			return;
		}
		const index = activeIndex + direction;
		if (index < 0 || index >= cards.length) return;
		event.preventDefault();
		lastWheelStep = now;
		moveTo(index);
	}, { passive: false });

	const params = new URLSearchParams(window.location.search);
	if (params.get("view") === "exhibition") {
		const index = links.findIndex(link => link.searchParams.get("id") === params.get("project"));
		setMode(true, Math.max(0, index));
	}
})();
