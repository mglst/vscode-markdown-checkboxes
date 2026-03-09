import { workspace } from 'vscode';
import * as taskList from 'markdown-it-task-lists';
import type MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token';

export function activate() {
    return {
        extendMarkdownIt(md: MarkdownIt) {
            return md.use(() => {
                const config = workspace.getConfiguration('markdown-checkboxes');
                md.use(taskList, {
                    enabled: config.get('enable'),
                    label: config.get('label'),
                    labelAfter: config.get('labelAfter')
                });
                return md.use(invalidCheckboxPlugin);
            });
        }
    };
}

function invalidCheckboxPlugin(md: MarkdownIt) {
    md.core.ruler.after('github-task-lists', 'invalid-task-lists', (state): boolean => {
        const tokens = state.tokens;
        for (let i = 2; i < tokens.length; i++) {
            const token = tokens[i];
            if (
                token.type === 'inline' &&
                tokens[i - 1].type === 'paragraph_open' &&
                tokens[i - 2].type === 'list_item_open' &&
                token.content.startsWith('[-] ')
            ) {
                const checkbox = new state.Token('html_inline', '', 0);
                checkbox.content = '<input class="task-list-item-checkbox" data-indeterminate type="checkbox" disabled="">';

                token.children!.unshift(checkbox);
                if (token.children![1]) {
                    token.children![1].content = token.children![1].content.slice(3);
                }
                token.content = token.content.slice(3);

                attrSet(tokens[i - 2], 'class', 'task-list-item');
                const parentIdx = parentToken(tokens, i - 2);
                if (parentIdx >= 0) {
                    attrSet(tokens[parentIdx], 'class', 'contains-task-list');
                }
            }
        }
        return false;
    });
}

function attrSet(token: Token, name: string, value: string) {
    const index = token.attrIndex(name);
    if (index < 0) {
        token.attrPush([name, value]);
    } else {
        token.attrs![index] = [name, value];
    }
}

function parentToken(tokens: Token[], index: number): number {
    const targetLevel = tokens[index].level - 1;
    for (let i = index - 1; i >= 0; i--) {
        if (tokens[i].level === targetLevel) {
            return i;
        }
    }
    return -1;
}
