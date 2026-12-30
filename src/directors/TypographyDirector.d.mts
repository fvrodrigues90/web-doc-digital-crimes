export const TEXT_ROLES:string[];export const FONT_FAMILIES:string[];
export function contrastRatio(a:string,b:string):number;
export function safeArea(config:any,options?:any):any;
export function inferTextRole(text:string,options?:any):string;
export function typographyEnabled(config:any,settings:any):boolean;
export function typographyErrors(layout:any,config:any):string[];
export class TypographyDirector{select(options:any):any;layout(options:any):any;}
