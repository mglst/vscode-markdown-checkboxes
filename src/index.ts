import { workspace, window, Uri, WorkspaceEdit, Position, Range } from 'vscode';
import type { ExtensionContext } from 'vscode';
import * as taskList from 'markdown-it-task-lists';
import type MarkdownIt from 'markdown-it';

const TOGGLE_URI = 'vscode://bierner.markdown-checkbox/toggle';
const CHECKBOX_TOKEN = 'task_list_checkbox';

export function activate(context: ExtensionContext) {
    context.subscriptions.push(
        window.registerUriHandler({
            handleUri(uri: Uri) {
                if (uri.path !== '/toggle') return;
                const params = new URLSearchParams(uri.query);
                const line = parseInt(params.get('line') ?? '', 10);
                const checked = params.get('checked') === 'true';
                const resource = params.get('resource');
                if (isNaN(line) || !resource) return;
                toggleCheckbox(Uri.parse(resource), line, checked);
            }
        })
    );

    return {
        extendMarkdownIt(md: MarkdownIt) {
            return md.use(() => {
                const config = workspace.getConfiguration('markdown-checkboxes');
                const enabled = config.get<boolean>('enable');
                md.use(taskList, {
                    enabled,
                    label: config.get('label'),
                    labelAfter: config.get('labelAfter')
                });
                if (enabled) {
                    md.use(clickableCheckboxes);
                }
                return md;
            });
        }
    };
}

/**
 * Wraps each task-list checkbox in a `vscode://` link that toggles the source line.
 *
 * The webview host only routes *trusted* (user-initiated) link clicks to VS Code, so the
 * user's click on the checkbox itself must land inside a real anchor.
 *
 * VS Code tokenizes without `env.currentDocument` (and caches the tokens), so the link is
 * built at render time rather than in the core rule.
 */
function clickableCheckboxes(md: MarkdownIt) {
    md.core.ruler.after('github-task-lists', 'clickable-task-lists', state => {
        for (const token of state.tokens) {
            if (token.type !== 'inline' || !token.map || !token.children) continue;
            for (const child of token.children) {
                if (child.type === 'html_inline' && child.content.startsWith('<input class="task-list-item-checkbox"')) {
                    child.type = CHECKBOX_TOKEN;
                    child.meta = { line: token.map[0], checked: child.content.includes('checked=""') };
                }
            }
        }
        return true;
    });

    md.renderer.rules[CHECKBOX_TOKEN] = (tokens, idx, _options, env) => {
        const token = tokens[idx];
        const resource = env?.currentDocument?.toString();
        if (!resource) return token.content;

        const href = TOGGLE_URI
            + '?line=' + token.meta.line
            + '&checked=' + !token.meta.checked
            + '&resource=' + encodeURIComponent(resource);
        return `<a class="task-list-item-toggle" href="${md.utils.escapeHtml(href)}">${token.content}</a>`;
    };
}

async function toggleCheckbox(resource: Uri, line: number, checked: boolean): Promise<void> {
    const document = await workspace.openTextDocument(resource);
    const lineText = document.lineAt(line).text;

    const unchecked = /^(\s*(?:[-*+]|\d+\.)\s+)\[ \]/;
    const checkedPat = /^(\s*(?:[-*+]|\d+\.)\s+)\[[xX]\]/;

    let newText: string;
    if (checked && unchecked.test(lineText)) {
        newText = lineText.replace(unchecked, '$1[x]');
    } else if (!checked && checkedPat.test(lineText)) {
        newText = lineText.replace(checkedPat, '$1[ ]');
    } else {
        return;
    }

    const edit = new WorkspaceEdit();
    edit.replace(resource, new Range(new Position(line, 0), new Position(line, lineText.length)), newText);
    await workspace.applyEdit(edit);
}
