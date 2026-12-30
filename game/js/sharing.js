// Sharing the score.

// the published build puts its own address here
const GAME_LINK = 'https://claude.ai/artifact/9nc7b9jRagVXE1H1Q4QqML';
let shareWords = '';

// LinkedIn fills in the words of a post only on a computer, and Facebook never does. Those get the link, and the words are copied for pasting
const IS_PHONE = !matchMedia('(hover:hover) and (pointer:fine)').matches;
const NEEDS_PASTE = IS_PHONE ? ['linkedin', 'facebook'] : ['facebook'];

function showPlaces(open) {
  $('places').hidden = !open;
  $('pshare').setAttribute('aria-expanded', open);
  $('shared').textContent = open
    ? `${IS_PHONE ? 'LinkedIn and Facebook only take' : 'Facebook only takes'} the link. Your score is copied when you choose ${IS_PHONE ? 'one' : 'it'}, so you can paste it in.`
    : '';
}

function prepareShareLinks() {
  const encode = encodeURIComponent;
  const words = encode(shareWords);
  const link = encode(GAME_LINK);
  const wordsAndLink = encode(shareWords + ' ' + GAME_LINK);
  const links = {
    linkedin: IS_PHONE
      ? 'https://www.linkedin.com/sharing/share-offsite/?url=' + link
      : 'https://www.linkedin.com/feed/?shareActive=true&text=' + wordsAndLink,
    whatsapp: 'https://wa.me/?text=' + wordsAndLink,
    x: `https://x.com/intent/tweet?text=${words}&url=${link}`,
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + link,
  };
  for (const place in links) {
    $('to-' + place).href = links[place];
  }
  showPlaces(false);
}

async function copyText(text) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (error) {
    const a = document.createElement('textarea');
    a.value = text;
    a.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text';
    document.body.append(a);
    a.select();
    try {
      copied = document.execCommand('copy');
    } catch {}
    a.remove();
  }
  return copied;
}

$('pshare').onclick = () => {
  showPlaces($('places').hidden);
  if (!$('places').hidden) {
    $('places').scrollIntoView({ block: 'nearest' });
  }
};

$('places').onclick = async event => {
  const link = event.target.closest('a');
  if (!link) {
    return;
  }
  const place = link.id.slice(3);
  const name = link.textContent;
  const words = shareWords + ' ' + GAME_LINK;
  const copied = place === 'linkedin' || NEEDS_PASTE.includes(place) ? await copyText(words) : 0;
  $('shared').textContent =
    copied === 0
      ? `${name} should open with your score filled in.`
      : !copied
        ? 'This app would not copy. Press and hold to copy it yourself: ' + words
        : NEEDS_PASTE.includes(place)
          ? `Your score is copied. Paste it into your ${name} post.`
          : 'LinkedIn should open with your score filled in. If the post is empty, paste: your score is copied.';
};
