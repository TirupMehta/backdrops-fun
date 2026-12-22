export type Motion={speed?:number;strength?:number;resolution?:number}
export function mount(canvas:HTMLCanvasElement,lake:boolean,props?:Motion):()=>void
