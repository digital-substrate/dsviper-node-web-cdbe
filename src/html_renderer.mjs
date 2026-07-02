// Coloured-output helpers — the Node twin of html_renderer.py. Pure string builders, no binding.
export const sp = () => '&nbsp;';
export const span = (klass, content) => `<span class="${klass}">${content}</span>`;

export const op = (content) => span('clr_operator', content);
export const keyword = (content) => span('clr_keyword', content);
export const userType = (content) => span('clr_user_type', content);
export const viperType = (content) => span('clr_viper_type', content);
export const number = (content) => span('clr_number', content);
export const boolean = (content) => keyword(content);
export const string = (content) => span('clr_string', content);
export const quote = (content) => span('clr_quote', content);
export const uuid = (content) => span('clr_uuid', content);
export const comment = (content) => span('clr_comment', content);
