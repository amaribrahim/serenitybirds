// ?frame=iphone is the only value that draws the phone frame; anything else leaves the page as it is.
export const frameFrom = search => new URLSearchParams(search).get("frame") === "iphone" ? "iphone" : "";
