/** Browser stand-in for the desktop window API: global pointer access is unavailable, so the orb follows the pointer over the page. */
export const cursorPosition = async (): Promise<{x:number;y:number}> => { throw new Error('Global pointer access is unavailable in the browser') }
export const getCurrentWindow = () => ({innerPosition:cursorPosition,scaleFactor:async()=>1})
