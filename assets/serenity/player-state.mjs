// Switching places keeps the play state: the new place plays only if the old one was playing.
export const playsAfterSwitch = ({ paused, ended }) => !paused && !ended;
