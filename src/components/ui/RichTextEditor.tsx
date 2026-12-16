'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { Mark, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import {
  Bold,
  Italic,
  Code,
  FileCode2,
  Quote,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  ImagePlus,
  Table as TableIcon,
  Rows3,
  Columns3,
  Trash2,
  Link2,
  Undo2,
  Redo2,
  Upload,
  Highlighter,
  Sparkles,
  Percent,
} from 'lucide-react';
import { uploadMediaFile } from '../../services/cloudinary';
import { ACCEPT_IMAGE_FILES, validateMediaFile } from '../../utils/mediaValidation';
import { ErrorMessage } from './ErrorMessage';
import { LoadingSpinner } from './LoadingSpinner';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    themeAccent: {
      setThemeAccent: (appearance?: 'pill' | 'text') => ReturnType;
      toggleThemeAccent: (appearance?: 'pill' | 'text') => ReturnType;
      unsetThemeAccent: () => ReturnType;
    };
  }
}

const ThemeAccentMark = Mark.create({
  name: 'themeAccent',

  addAttributes() {
    return {
      appearance: {
        default: 'pill',
        parseHTML: (element) => element.getAttribute('data-theme-accent') || 'pill',
        renderHTML: (attributes) => ({
          'data-theme-accent': attributes.appearance || 'pill',
          class:
            attributes.appearance === 'text'
              ? 'theme-accent-text-mark'
              : 'theme-accent-highlight',
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'mark[data-theme-accent]' }, { tag: 'mark.theme-accent-highlight' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['mark', mergeAttributes(HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setThemeAccent:
        (appearance = 'pill') =>
        ({ commands }) =>
          commands.setMark(this.name, { appearance }),
      toggleThemeAccent:
        (appearance = 'pill') =>
        ({ commands }) =>
          commands.toggleMark(this.name, { appearance }),
      unsetThemeAccent:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-h': () => this.editor.commands.toggleThemeAccent('pill'),
    };
  },
});

const METRIC_REGEX =
  /(?:[+-]?\d+(?:[.,]\d+)?%|\$\d+(?:[.,]\d+)?[KMBkmb+]?|\b\d+(?:[.,]\d+)?(?:ms|s|x|X|[KMBkmb]\+?)\b)/g;

interface RichTextEditorProps {
  label?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  error?: string;
  readOnly?: boolean;
  required?: boolean;
  minHeight?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Write formatted content with headings, lists, code, quotes, images, and tables...',
  error,
  readOnly = false,
  required = false,
  minHeight = '200px',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
      }),
      ThemeAccentMark,
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-lg max-w-full my-3 border border-white/10',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Placeholder.configure({ placeholder }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value,
    editable: !readOnly,
    onUpdate: ({ editor: instance }) => {
      onChange(instance.getHTML());
    },
  });

  // Sync editable state during loading/submitting
  useEffect(() => {
    if (editor) {
      editor.setEditable(!readOnly);
    }
  }, [editor, readOnly]);

  // Keep external value resets in sync (e.g. switching selected item in CMS)
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || '', false);
    }
  }, [value, editor]);

  const handleInsertImageUrl = () => {
    if (!editor || readOnly) return;
    const url = window.prompt('Enter image URL (https://...)');
    if (url && url.trim()) {
      editor.chain().focus().setImage({ src: url.trim() }).run();
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor || readOnly) return;
    setUploadError(null);

    const validationError = validateMediaFile(file, 'image');
    if (validationError) {
      setUploadError(validationError);
      e.target.value = '';
      return;
    }

    setIsUploadingImage(true);
    try {
      const uploaded = await uploadMediaFile(file, 'terminal-portfolio/editor', undefined, 'image');
      editor.chain().focus().setImage({ src: uploaded.url }).run();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleToggleLink = () => {
    if (!editor || readOnly) return;
    const previous = editor.getAttributes('link').href || '';
    const url = window.prompt('Enter link URL (leave empty to remove)', previous);
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
    }
  };

  const handleAutoHighlightMetrics = () => {
    if (!editor || readOnly) return;
    const { state, view } = editor;
    const markType = state.schema.marks.themeAccent;
    if (!markType) return;

    const tr = state.tr;
    let applied = 0;

    state.doc.descendants((node, pos, parent) => {
      if (!node.isText || !node.text) return;
      if (parent && parent.type.name === 'codeBlock') return;
      if (node.marks.some((m) => m.type === markType || m.type.name === 'code')) return;

      METRIC_REGEX.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = METRIC_REGEX.exec(node.text)) !== null) {
        const from = pos + match.index;
        const to = from + match[0].length;
        tr.addMark(from, to, markType.create({ appearance: 'pill' }));
        applied += 1;
      }
    });

    if (applied > 0) {
      view.dispatch(tr);
    }
  };

  const ToolBtn: React.FC<{
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    title: string;
    children: React.ReactNode;
  }> = ({ active, disabled, onClick, title, children }) => (
    <button
      type="button"
      title={title}
      disabled={readOnly || disabled}
      onClick={onClick}
      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs transition ${
        active
          ? 'bg-sky-500/25 text-sky-300 ring-1 ring-sky-400/50'
          : 'text-slate-300 hover:bg-white/10 hover:text-white'
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {children}
    </button>
  );

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-slate-300">
          {label}
          {required && <span className="ml-1 text-rose-400">*</span>}
        </label>
      )}

      <div
        className={`overflow-hidden rounded-xl border bg-slate-950/80 transition ${
          error
            ? 'border-rose-500/70'
            : 'border-slate-700/80 focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-500/20'
        } ${readOnly ? 'opacity-70' : ''}`}
      >
        {/* Formatting Toolbar */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-800 bg-slate-900/90 px-2 py-1.5">
          {/* Headings H1-H4 */}
          <ToolBtn
            title="Heading 1"
            active={editor?.isActive('heading', { level: 1 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            <Heading1 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Heading 2"
            active={editor?.isActive('heading', { level: 2 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Heading 3"
            active={editor?.isActive('heading', { level: 3 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Heading 4"
            active={editor?.isActive('heading', { level: 4 })}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 4 }).run()}
          >
            <Heading4 className="h-3.5 w-3.5" />
          </ToolBtn>

          <span className="mx-1 h-4 w-px bg-slate-700" />

          {/* Text Marks */}
          <ToolBtn
            title="Bold"
            active={editor?.isActive('bold')}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Italic"
            active={editor?.isActive('italic')}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Inline Code"
            active={editor?.isActive('code')}
            onClick={() => editor?.chain().focus().toggleCode().run()}
          >
            <Code className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Code Block"
            active={editor?.isActive('codeBlock')}
            onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          >
            <FileCode2 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Blockquote"
            active={editor?.isActive('blockquote')}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Insert / Edit Link"
            active={editor?.isActive('link')}
            onClick={handleToggleLink}
          >
            <Link2 className="h-3.5 w-3.5" />
          </ToolBtn>

          <span className="mx-1 h-4 w-px bg-slate-700" />

          {/* Theme Accent Keyword & Metric Highlights */}
          <ToolBtn
            title="Highlight Selected Keyword / Metric Badge with Terminal Theme Color (Ctrl+Shift+H)"
            active={editor?.isActive('themeAccent', { appearance: 'pill' })}
            onClick={() => editor?.chain().focus().toggleThemeAccent('pill').run()}
          >
            <Highlighter
              className="h-3.5 w-3.5"
              style={{ color: 'var(--terminal-accent, #38bdf8)' }}
            />
            <span className="ml-1 hidden text-[10px] font-medium sm:inline">Accent</span>
          </ToolBtn>
          <ToolBtn
            title="Color Selected Keyword Text with Terminal Theme Color"
            active={editor?.isActive('themeAccent', { appearance: 'text' })}
            onClick={() => editor?.chain().focus().toggleThemeAccent('text').run()}
          >
            <Sparkles
              className="h-3.5 w-3.5"
              style={{ color: 'var(--terminal-accent, #38bdf8)' }}
            />
          </ToolBtn>
          <ToolBtn
            title="Auto-Highlight All Percentages & Metrics (e.g. 68%, 99.98%, 45M+, 48ms)"
            onClick={handleAutoHighlightMetrics}
          >
            <Percent
              className="h-3.5 w-3.5"
              style={{ color: 'var(--terminal-accent, #38bdf8)' }}
            />
            <span className="ml-0.5 hidden text-[10px] font-medium sm:inline">Auto %</span>
          </ToolBtn>

          <span className="mx-1 h-4 w-px bg-slate-700" />

          {/* Lists */}
          <ToolBtn
            title="Bullet List (UL)"
            active={editor?.isActive('bulletList')}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Ordered List (OL)"
            active={editor?.isActive('orderedList')}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolBtn>

          <span className="mx-1 h-4 w-px bg-slate-700" />

          {/* Images */}
          <ToolBtn title="Insert Image by URL" onClick={handleInsertImageUrl}>
            <ImagePlus className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            title="Upload Image into Editor"
            disabled={isUploadingImage}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploadingImage ? (
              <LoadingSpinner size="xs" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
          </ToolBtn>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT_IMAGE_FILES}
            className="hidden"
            onChange={handleUploadImage}
          />

          <span className="mx-1 h-4 w-px bg-slate-700" />

          {/* Table Controls */}
          <ToolBtn
            title="Insert 3×3 Table"
            active={editor?.isActive('table')}
            onClick={() =>
              editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
          >
            <TableIcon className="h-3.5 w-3.5" />
          </ToolBtn>
          {editor?.isActive('table') && (
            <>
              <ToolBtn
                title="Add Row"
                onClick={() => editor.chain().focus().addRowAfter().run()}
              >
                <Rows3 className="h-3.5 w-3.5" />
                <span className="ml-0.5 text-[10px]">+R</span>
              </ToolBtn>
              <ToolBtn
                title="Add Column"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
              >
                <Columns3 className="h-3.5 w-3.5" />
                <span className="ml-0.5 text-[10px]">+C</span>
              </ToolBtn>
              <ToolBtn
                title="Delete Table"
                onClick={() => editor.chain().focus().deleteTable().run()}
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
              </ToolBtn>
            </>
          )}

          <div className="ml-auto flex items-center gap-0.5">
            <ToolBtn
              title="Undo"
              disabled={!editor?.can().undo()}
              onClick={() => editor?.chain().focus().undo().run()}
            >
              <Undo2 className="h-3.5 w-3.5" />
            </ToolBtn>
            <ToolBtn
              title="Redo"
              disabled={!editor?.can().redo()}
              onClick={() => editor?.chain().focus().redo().run()}
            >
              <Redo2 className="h-3.5 w-3.5" />
            </ToolBtn>
          </div>
        </div>

        {/* Editable Body */}
        <div
          className="rich-content max-h-[420px] overflow-y-auto px-3.5 py-3 text-sm text-slate-100"
          style={{ minHeight }}
          onClick={() => !readOnly && editor?.commands.focus()}
        >
          <EditorContent editor={editor} />
        </div>
      </div>

      {uploadError && (
        <ErrorMessage message={uploadError} onClose={() => setUploadError(null)} />
      )}
      {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
    </div>
  );
};
