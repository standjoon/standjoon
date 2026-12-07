const button = document.getElementById("customMenuBtn");
const nav = document.getElementById("legoNav");

function setMenuOpen(open) {
	nav.hidden = !open;
	button.setAttribute("aria-expanded", String(open));
}

button.addEventListener("click", function() {
	setMenuOpen(nav.hidden);
});

document.addEventListener("click", function(event) {
	if (!nav.hidden && !button.contains(event.target) && !nav.contains(event.target)) {
		setMenuOpen(false);
	}
});

document.addEventListener("keydown", function(event) {
	if (event.key === "Escape" && !nav.hidden) {
		setMenuOpen(false);
		button.focus();
	}
});
