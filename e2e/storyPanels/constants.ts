/** The manager address of one story. */
export const MANAGER_PATH_PREFIX = '/?path=/story/';

/** The preview frame the manager draws the story in. */
export const PREVIEW_IFRAME = '#storybook-preview-iframe';

/** The item class every collection demo uses. */
export const ITEM = '.keynav-playground__item';

/** Control names that are demo copy or structure, never library options. */
export const CONTENT_CONTROL_NAMES = [
  'items',
  'tiles',
  'label',
  'dialog',
  'triggerLabel',
  'openLabel',
  'closeLabel',
  'title',
  'description',
  'fieldLabel',
  'saveLabel',
  'stateReadout',
  'focusedReadout',
  'selectedReadout',
  'actionsLog',
  'disabledIds',
  'showTypeahead',
  'showCount',
  'onFocusedIdChange',
  'onSelectedIdsChange',
  'onActivate',
  'onRename',
  'onMenu',
  'onOpen',
  'onClose',
  'onEscape',
];

/** Each playground and the option controls it shows, in order. */
export const CONTROLS_BY_STORY: Record<string, string[]> = {
  'react-usekeynav--playground': [
    'layout',
    'wrap',
    'rtl',
    'typeahead',
    'selection',
    'selectionModel',
    'columns',
    'editing',
  ],
  'react-usekeynav--selection': ['selection', 'selectionModel'],
  'react-usefocustrap--playground': ['initialFocus', 'returnFocus'],
  'core-createkeynav--vanilla-list': ['wrap'],
  'core-createkeynav--vanilla-grid': ['columns', 'wrap'],
  'core-createfocustrap--vanilla-dialog-trap': ['initialFocus', 'returnFocus'],
};
