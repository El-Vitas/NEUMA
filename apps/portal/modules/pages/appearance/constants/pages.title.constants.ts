/** The box and its sizer share one grid cell, so the box is as tall as the text in the sizer. */
export const PAGE_TITLE_FIELD_STACK_CLASS = 'col-start-1 row-start-1 min-w-0 whitespace-pre-wrap wrap-anywhere';

export const PAGE_TITLE_FIELD_BOX_CLASS = 'resize-none overflow-hidden';

export const PAGE_TITLE_FIELD_SIZER_CLASS = 'pointer-events-none invisible before:content-[attr(data-value)]';

/** A title is one paragraph: a pasted line break becomes a space. */
export const PAGE_TITLE_LINE_BREAKS = /[\r\n]+/g;
