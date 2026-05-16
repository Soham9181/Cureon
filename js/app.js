const video = document.getElementById('heroVideo');
const audioBtn = document.getElementById('audioToggleBtn');

if (video && audioBtn) {
    audioBtn.addEventListener('click', () => {
        if (video.muted) {
            video.muted = false;
            audioBtn.innerHTML = '🔊';
        } else {
            video.muted = true;
            audioBtn.innerHTML = '🔇';
        }
    });
}
