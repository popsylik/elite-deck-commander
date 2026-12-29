// Vider le chemin suffit : le composant enregistre le réglage et le plugin remet son image.
for (const button of document.querySelectorAll("[data-clear]")) {
	button.addEventListener("click", () => (document.getElementById(button.dataset.clear).value = ""));
}

// Le plugin dit quelles lignes sont utiles pour le choix en cours.
SDPIComponents.streamDeckClient.sendToPropertyInspector.subscribe(({ payload }) => {
	if (payload.event !== "layout") return;
	const { event, twoImages, ...items } = payload;
	for (const [id, visible] of Object.entries(items)) showItem(id, visible);
	if (twoImages === undefined) return;
	showItem("imageOnItem", twoImages);
	const image = document.getElementById("imageOffItem");
	image.setAttribute("label", twoImages ? "Off image" : "Image");
	image.requestUpdate(); // Le composant ne se redessine pas seul quand son nom change.
});

function showItem(id, visible) {
	document.getElementById(id).style.display = visible ? "" : "none";
}
