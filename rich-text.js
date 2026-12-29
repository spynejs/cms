// The rich text editor for @spynejs/cms.
//
// The CMS contains no part of TinyMCE. An application that wants to edit text
// as rich text installs TinyMCE itself and loads it before the CMS starts:
//
//   npm install --save-dev tinymce
//
//   import { SpyneCmsPlugin } from '@spynejs/cms';
//   import '@spynejs/cms/rich-text.js';
//
// This file only names the parts of TinyMCE the CMS's editor uses; they come
// from the application's own copy. TinyMCE puts itself on `window.tinymce`,
// where the CMS looks for it. Without this file the CMS edits every text in its
// plain field and shows no rich text button.
//
// TinyMCE is made by Tiny Technologies, Inc. and has a license of its own:
// https://www.tiny.cloud/docs/tinymce/latest/license-key/

// The core first: every other file adds itself to it.
import 'tinymce/tinymce.js';

import 'tinymce/themes/silver/theme.js';
import 'tinymce/models/dom/model.js';
import 'tinymce/icons/default/icons.js';

import 'tinymce/plugins/anchor/plugin.js';
import 'tinymce/plugins/autolink/plugin.js';
import 'tinymce/plugins/charmap/plugin.js';
import 'tinymce/plugins/code/plugin.js';
import 'tinymce/plugins/fullscreen/plugin.js';
import 'tinymce/plugins/insertdatetime/plugin.js';
import 'tinymce/plugins/link/plugin.js';
import 'tinymce/plugins/lists/plugin.js';
import 'tinymce/plugins/pagebreak/plugin.js';
import 'tinymce/plugins/preview/plugin.js';
import 'tinymce/plugins/searchreplace/plugin.js';
import 'tinymce/plugins/table/plugin.js';
import 'tinymce/plugins/visualblocks/plugin.js';
import 'tinymce/plugins/visualchars/plugin.js';
import 'tinymce/plugins/wordcount/plugin.js';

import 'tinymce/skins/ui/oxide-dark/skin.js';
import 'tinymce/skins/ui/oxide-dark/content.js';
import 'tinymce/skins/content/default/content.js';
