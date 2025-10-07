import { addWebpackPatch } from './utils/webpack';
import './utils/fetchHook';
import { loadPlugins } from './plugins';

document.addEventListener('DOMContentLoaded', () => {
  const origSetTrackList = (window as any).dzPlayer.setTrackList;
  (window as any).dzPlayer.setTrackList = function (data, ...args: any[]) {
    // needed for deezer's player to accept 320/flac responses

    for (let i = 0; i < data.data.length; i++) {
      const id = parseInt(data.data[i].SNG_ID);
      if (id >= 0) {
        // don't change filesizes on user-upped tracks
        data.data[i].FILESIZE_MP3_320 = '1';
        data.data[i].FILESIZE_FLAC = '1';
      }
    }

    return origSetTrackList.call(this, data, ...args);
  };
});

addWebpackPatch('LinkComponent', (exports) => {
  const LinkComponent = exports.A;
  const origRender = LinkComponent.render;
  LinkComponent.render = function (...args: any[]) {
    // console.log('[PATCH] LinkComponent render called, props:', args[0]);
    return origRender.apply(this, args);
  };
  exports.A = LinkComponent;
});

addWebpackPatch(['class m extends', 'isOpenDropDown', 'items', 'p=m'], (exports) => {
  const TabBar = exports.A;
  const origRender = TabBar.prototype.render;
  TabBar.prototype.render = function (...args: any[]) {
    const { props: { items } } = this;
    const downloadsItem = items.find((item: any) => item.id === 'downloads');
    if (downloadsItem) downloadsItem.disabled = false;
    this.props.items = items;
    return origRender.apply(this, args);
  };
  exports.A = TabBar;
});

addWebpackPatch('renderDownload', (exports) => {
  console.log('w', exports);
});

loadPlugins();
