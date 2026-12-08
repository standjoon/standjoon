(() => {
	const gallery = document.getElementById("gallery-container");
	const toggle = document.querySelector(".exhibition-toggle");
	const cards = Array.from(gallery.querySelectorAll(".gallery-item"));
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	if (!cards.length) return;

	const links = cards.map(card => new URL(card.href));
	const reflection = document.createElement("img");
	reflection.className = "exhibition-reflection";
	reflection.alt = "";
	reflection.hidden = true;
	gallery.parentElement.append(reflection);

	const reflectionSize = new ResizeObserver(([entry]) => {
		reflection.style.width = `${entry.contentRect.width}px`;
	});

	let activeIndex = 0;
	let lastWheelStep = -Infinity;
	let frame = 0;

	function centerOf(card) {
		return card.offsetLeft + card.offsetWidth / 2 - gallery.clientWidth / 2;
	}

	function updatePosition(index) {
		cards[activeIndex].classList.remove("is-centered");
		activeIndex = index;
		cards[activeIndex].classList.add("is-centered");

		reflectionSize.disconnect();
		const image = cards[activeIndex].querySelector(".gallery-display img");
		reflection.hidden = !image;
		if (image) {
			reflection.src = image.currentSrc || image.src;
			reflection.style.width = `${image.getBoundingClientRect().width}px`;
			reflectionSize.observe(image);
		}
	}

	function saveView(enabled) {
		const url = new URL(window.location.href);
		if (enabled) {
			url.searchParams.set("view", "exhibition");
			url.searchParams.set("project", links[activeIndex].searchParams.get("id"));
		} else {
			url.searchParams.set("view", "all");
			url.searchParams.delete("project");
		}
		history.replaceState(history.state, "", url);
	}

	function moveTo(index, smooth = true) {
		const targetIndex = Math.max(0, Math.min(index, cards.length - 1));
		gallery.scrollTo({
			left: centerOf(cards[targetIndex]),
			behavior: smooth && !reducedMotion.matches ? "smooth" : "instant"
		});
	}

	function setMode(enabled, index = 0) {
		gallery.classList.toggle("is-exhibition", enabled);
		toggle.setAttribute("aria-pressed", String(!enabled));
		cards.forEach((card, i) => {
			const link = new URL(links[i]);
			link.searchParams.set("view", enabled ? "exhibition" : "all");
			card.href = link.href;
		});
		if (enabled) {
			gallery.tabIndex = 0;
			updatePosition(index);
			moveTo(index, false);
		} else {
			reflection.hidden = true;
			reflectionSize.disconnect();
			gallery.removeAttribute("tabindex");
			cards[activeIndex].classList.remove("is-centered");
			gallery.scrollLeft = 0;
		}
		saveView(enabled);
	}

	toggle.hidden = false;
	toggle.addEventListener("click", () => setMode(!gallery.classList.contains("is-exhibition"), activeIndex));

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
		});
	}, { passive: true });

	gallery.addEventListener("keydown", event => {
		if (!gallery.classList.contains("is-exhibition")) return;
		if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
		event.preventDefault();
		moveTo(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
	});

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
	const index = links.findIndex(link => link.searchParams.get("id") === params.get("project"));
	setMode(params.get("view") !== "all", Math.max(0, index));
})();
