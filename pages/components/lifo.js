document.querySelectorAll(".arrow-back").forEach((button) => {
    button.addEventListener("click", () => {
        window.history.back();
    });
});

document.querySelectorAll(".arrow-forward").forEach((button) => {
    button.addEventListener("click", () => {
        window.history.forward();
    });
});
