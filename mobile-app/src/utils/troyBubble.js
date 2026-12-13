/**
 * TroyStack - the layout of a chat bubble in Troy's chat
 *
 * A reply on an iPhone 12/13 showed cut off mid word, its last line
 * running past the bubble's right edge with blank space under it, above the
 * Total Stack Value card. The saved reply was whole. Two things in the
 * bubble's layout let that happen.
 *
 * 1. The bubble had only a maxWidth of 85% and sized itself to its content.
 *    react-native-markdown-display gives each paragraph width 100%, and a
 *    percent inside a container sized by its content has nothing to resolve
 *    against, so the text was measured at one width and drawn at another.
 *    The cards inside the bubble size their rows with flex too. So Troy's
 *    bubble now has a set width, and every percent and flex row inside it
 *    resolves against that.
 *
 * 2. The library lays a paragraph out as a wrapping row. A run of text in a
 *    wrapping row is measured as if it had the whole line to itself, so a
 *    long paragraph with bold spans measured wider than the bubble. Each
 *    paragraph is now a column and its text may shrink to the bubble.
 *
 * Nothing here imports React Native, so it runs under `node --test`.
 */

export const BUBBLE_WIDTH = '85%';

/** The outer view of one message, user or Troy. */
export function bubbleFrame(role) {
  if (role === 'user') {
    return { alignSelf: 'flex-end', maxWidth: BUBBLE_WIDTH, marginBottom: 12 };
  }
  return { alignSelf: 'flex-start', width: BUBBLE_WIDTH, marginBottom: 12 };
}

/** The style map handed to Markdown for Troy's replies. */
export const TROY_MARKDOWN_STYLE = Object.freeze({
  body: { color: '#f5f5f5', fontSize: 15, lineHeight: 22 },
  paragraph: {
    marginTop: 0,
    marginBottom: 4,
    flexDirection: 'column',
    flexWrap: 'nowrap',
    alignItems: 'stretch',
    width: '100%',
  },
  textgroup: { flexShrink: 1 },
  // The library sizes an image with flex 1, which in a column would set its
  // height to nothing, so an image stretches to the paragraph's width instead.
  // No width or height here: react-native-fit-image throws when a style
  // carries one without the other, and it works out the height itself.
  image: { flex: 0, alignSelf: 'stretch' },
  strong: { fontWeight: '700' },
  em: { fontStyle: 'italic' },
  bullet_list: { marginTop: 2, marginBottom: 2 },
  ordered_list: { marginTop: 2, marginBottom: 2 },
  list_item: { marginTop: 1, marginBottom: 1 },
});
