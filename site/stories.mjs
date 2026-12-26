// Fictional stories in the same row-major order as the synthetic gallery.
// Even positions are cats, odd positions are dogs in this particular sheet.
const profiles=[
  ["Kopi", "I used to watch breakfast from under the fridge. This morning I came out and sat on a slipper. Just one paw, but it counts.", "Dulu saya mengintai waktu sarapan dari bawah peti sejuk. Pagi ini saya keluar dan pijak selipar. Sebelah kaki pun dah kira berani."],
  ["Milo", "I carry my lead to the door every morning. On rainy days I carry it straight back to bed.", "Setiap pagi saya bawa tali jalan ke pintu. Kalau hujan, saya bawa balik ke tempat tidur."],
  ["Luna", "When the house goes quiet, I come looking for a lap. Leave a little room for my tail.", "Bila rumah dah sunyi, saya mula mencari pangkuan. Tinggalkan sedikit ruang untuk ekor saya."],
  ["Scout", "There are three benches on our walk. I know which one has my friend on it, even when he changes his hat.", "Ada tiga bangku di laluan kami. Saya tahu kawan saya duduk di bangku mana walaupun dia tukar topi."],
  ["Arang", "My foster mum thought the black cushion was purring. I’d been there for an hour.", "Ibu angkat saya hairan mendengar kusyen hitam berdengkur. Saya dah sejam tidur di situ."],
  ["Jet", "A tennis ball once rolled under the gate. Now I check that spot on every walk. Just in case.", "Pernah sekali bola tenis bergolek ke bawah pagar. Sekarang saya periksa tempat itu setiap kali keluar. Mana tahu ada lagi."],
  ["Inky", "I put one paw on your page when it’s time to stop reading. Two paws mean you’ve missed dinner.", "Kalau saya letak sebelah kaki atas buku, masa membaca dah tamat. Kalau dua, waktu makan pun dah lepas."],
  ["Bean", "The first word I learnt here was “gentle”. Now I can take a treat without waking the puppy beside me.", "Perkataan pertama yang saya belajar di sini ialah “perlahan”. Sekarang saya boleh ambil snek tanpa mengejutkan anak anjing di sebelah."],
  ["Abu", "I keep a lookout for the little gecko on the other side of the window. We meet most evenings.", "Saya tunggu cicak kecil di luar tingkap. Hampir setiap petang kami berjumpa."],
  ["Bobo", "My tail gives me away at hide-and-seek. It starts thumping before anyone has found me.", "Ekor saya selalu bocorkan tempat persembunyian saya. Belum sempat orang jumpa, ekor dah mengetuk lantai."],
  ["Pepper", "I had a whole basket of toys to choose from. I picked the basket.", "Saya boleh pilih apa sahaja dalam bakul mainan. Saya pilih bakul itu sendiri."],
  ["Juno", "I used to stop at the stairs. Yesterday we made it to the top together and sat there for a long time.", "Dulu saya berhenti di kaki tangga. Semalam kami berjaya naik sampai ke atas dan duduk lama di situ bersama."],
  ["Miso", "The kitchen stool is my front-row seat. I watch all the chopping, right up until someone gets out the blender.", "Bangku dapur tempat duduk istimewa saya. Saya tengok orang memotong sayur sampai ada yang keluarkan pengisar."],
  ["Dobby", "I have one ear for the doorbell and one for the rustle of a biscuit packet. Both work beautifully.", "Sebelah telinga saya dengar loceng pintu, sebelah lagi dengar bunyi paket biskut. Dua-dua cekap."],
  ["Suri", "I tilt my head when people say my name. Sometimes they tilt theirs back. That’s how I make friends.", "Saya sengetkan kepala bila orang panggil nama saya. Kadang-kadang mereka ikut sama. Begitulah kami mula berkawan."],
  ["Koko", "My favourite walk is the slow one with the old dog next door. We stop for every interesting smell.", "Saya paling suka berjalan perlahan dengan anjing tua jiran sebelah. Kami berhenti setiap kali terhidu bau menarik."],
  ["Kaya", "A sunbeam crosses the floor every morning. I follow it from the bookshelf to the very last tile.", "Setiap pagi cahaya matahari melintasi lantai. Saya ikut dari rak buku sampai ke jubin terakhir."],
  ["Roti", "I bring my soft toy to the water bowl. We’ve both been running, after all.", "Saya bawa anak patung ke mangkuk air. Kami berdua baru habis berlari."],
  ["Ciku", "Visitors used to see just the tips of my ears behind the sofa. Today I showed them my whiskers too.", "Dulu tetamu cuma nampak hujung telinga saya di belakang sofa. Hari ini saya tunjuk misai sekali."],
  ["Benji", "I learnt to sit on a blue mat. We took it to the park, and suddenly the park felt like home.", "Saya belajar duduk atas tikar biru. Bila kami bawa tikar itu ke taman, terus rasa macam di rumah."],
  ["Teh", "I chirp at the birds outside, then wait for an answer. This morning a little brown one chirped back.", "Saya berkicau pada burung di luar dan tunggu jawapan. Pagi ini seekor burung kecil berwarna coklat membalas."],
  ["Rio", "There’s a puddle on the way home. I go round it on the way out and straight through it on the way back.", "Ada lopak di laluan kami. Bila keluar saya elak, bila balik saya redah."],
  ["Nala", "I like a quiet hello. Sit down, hold out a finger and let me take care of the introductions.", "Saya suka sapaan lembut. Duduk dan hulurkan jari. Biar saya yang mula berkenalan."],
  ["Rusty", "One ear goes up when the gate opens. Both go up when I hear the word “park”.", "Sebelah telinga saya tegak bila pagar dibuka. Sebut sahaja “taman”, dua-dua terus tegak."],
  ["Bijan", "Every night I carry a little felt mouse into the hall. Every morning it’s back in my bed. A mystery.", "Setiap malam saya bawa tikus mainan ke ruang tamu. Setiap pagi ia kembali ke tempat tidur saya. Pelik betul."],
  ["Pippin", "After a bath I run three laps of the living room. My foster dad calls it the spin cycle.", "Selepas mandi saya berlari tiga pusingan di ruang tamu. Ayah angkat kata saya macam mesin basuh."],
  ["Awan", "The laundry comes in warm from the sun. My job is to put a neat little dent in the middle.", "Baju yang baru diangkat dari ampaian masih hangat. Tugas saya buat lekuk kecil di tengah timbunan itu."],
  ["Teddy", "When the rain gets loud I lean against a friendly knee. We listen together until it passes.", "Bila hujan makin lebat, saya bersandar pada lutut teman saya. Kami dengar bunyi hujan bersama sampai reda."],
  ["Merah", "I learnt the sound of the afternoon school bus. It means my favourite storyteller is almost home.", "Saya kenal bunyi bas sekolah waktu petang. Itu tandanya pencerita kegemaran saya dah hampir sampai."],
  ["Bingo", "Yesterday I brought the ball all the way back. We were both so surprised we forgot to throw it again.", "Semalam saya bawa bola balik sampai ke tangan teman saya. Kami berdua begitu terkejut sampai terlupa nak baling lagi."],
  ["Lily", "I sleep on the end of the bed. By morning I’m on the pillow. Nobody has worked out how.", "Saya tidur di hujung katil. Pagi-pagi saya dah ada atas bantal. Tiada siapa tahu macam mana."],
  ["Pongo", "I can tell the volunteers apart by their footsteps. The quick little steps belong to the one who plays tug.", "Saya kenal setiap sukarelawan melalui bunyi langkah. Yang melangkah cepat itu kawan saya bermain tarik tali."],
  ["Chia", "I love a cardboard box with two doors. One for grand entrances, one for very quick exits.", "Saya suka kotak yang ada dua pintu. Satu untuk masuk dengan bergaya, satu lagi untuk cabut cepat."],
  ["Bruno", "The puppy in the next pen was crying on his first night. I slept by the fence so he could see me.", "Anak anjing di kandang sebelah menangis pada malam pertamanya. Saya tidur dekat pagar supaya dia nampak saya."],
  ["Remy", "I pat the empty chair beside me when someone walks past. There’s a good view of the garden from here.", "Saya tepuk kerusi kosong di sebelah bila orang lalu. Dari sini boleh nampak seluruh taman."],
  ["Momo", "On my first outing I only got as far as the gate. Today we made it to the mango tree.", "Kali pertama keluar, saya cuma sampai ke pagar. Hari ini kami sampai ke pokok mangga."],
  ["Tofu", "I sit by the laptop during meetings. Once I blinked at six people and all six blinked back.", "Saya duduk di sebelah komputer riba waktu mesyuarat. Pernah saya kelip mata pada enam orang dan keenam-enamnya membalas."],
  ["Waffle", "I pick up my bowl when breakfast is over. Sometimes I carry it over to ask for a second opinion.", "Lepas sarapan saya angkat mangkuk sendiri. Kadang-kadang saya bawa kepada penjaga untuk tanya kalau boleh tambah lagi."],
  ["Poppy", "I watch the washing machine turn from the safety of my stool. The last sock is always the most exciting.", "Saya tengok mesin basuh berpusing dari atas bangku. Stoking terakhir itulah yang paling menarik."],
  ["Ollie", "Give me a minute to sniff your shoes. Once we’re friends I’ll follow you from room to room.", "Beri saya seminit untuk hidu kasut awak. Bila dah berkawan, ke mana awak pergi pun saya ikut."],
  ["Oyen", "I announce breakfast to the whole house. The clock and I disagree about when breakfast should be.", "Saya umumkan waktu sarapan kepada seisi rumah. Cuma jam di dinding tak sependapat dengan saya."],
  ["Simba", "I like to run alongside the fence when the children race past. So far we’ve all won every time.", "Saya suka berlari di tepi pagar bila budak-budak berlumba di luar. Setakat ini kami semua menang setiap kali."],
  ["Kiki", "I can hear the toy drawer open from two rooms away. I arrive before you’ve even picked a toy.", "Dari dua bilik jauhnya pun saya boleh dengar laci mainan dibuka. Belum sempat awak pilih, saya dah sampai."],
  ["Archie", "Someone taught me to offer a paw. I keep offering the other one too, just to be polite.", "Saya diajar hulur kaki untuk bersalam. Saya hulur yang sebelah lagi juga, barulah sopan."],
  ["Yuzu", "I found the warm patch where the kettle used to sit. Now everyone has tea in the other room.", "Saya jumpa tempat hangat bekas cerek di dapur. Sekarang semua orang minum teh di bilik sebelah."],
  ["Maple", "My best trick is waiting by the gate until my lead clicks on. My feet do a little dance while I wait.", "Saya pandai tunggu di pintu pagar sampai tali dipasang. Sambil menunggu, kaki saya menari sedikit."],
  ["Honey", "I leave a tiny gap beside me on the sofa. It’s just big enough for your hand to rest there.", "Saya tinggalkan sedikit ruang di sebelah saya atas sofa. Muat untuk awak letak tangan di situ."],
  ["Biscuit", "At the end of our walk I choose a leaf to carry home. We have quite a collection by the door.", "Setiap kali habis berjalan saya pilih sehelai daun untuk dibawa pulang. Dah banyak koleksi kami di tepi pintu."],
  ["Soya", "My eyes follow the ceiling fan until I get sleepy. One slow turn usually does it.", "Mata saya ikut kipas siling sampai mengantuk. Selalunya satu pusingan perlahan pun dah cukup."],
  ["Mochi", "I rest my chin on the towel while my paws get dried. I stay there a little longer for the ear rubs.", "Saya letak dagu atas tuala semasa kaki dilap. Saya tunggu lama sedikit supaya telinga pun diusap."],
  ["Bunga", "The first time my foster family heard me purr, everyone stopped talking to listen.", "Kali pertama keluarga angkat dengar saya mendengkur manja, semua berhenti bercakap untuk mendengarnya."],
  ["Lucky", "On busy mornings I carry one clean sock to the door. I’m still working on finding its partner.", "Pagi-pagi yang sibuk saya bawa sebelah stoking bersih ke pintu. Saya masih belajar cari pasangannya."],
  ["Jiji", "I tap the glass when a raindrop races down the window. Today I picked the winner three times.", "Saya sentuh cermin bila titisan hujan berlumba menuruni tingkap. Hari ini tiga kali saya pilih yang menang."],
  ["Churro", "I brought my squeaky duck to training. It squeaked just as I sat down, and everyone clapped.", "Saya bawa itik mainan ke sesi latihan. Ia berbunyi sebaik sahaja saya duduk, lalu semua orang bertepuk tangan."],
  ["Madu", "I make little biscuits on a folded blanket before bed. There’s a special soft corner I save for last.", "Sebelum tidur saya uli selimut yang dilipat. Sudut paling lembut saya simpan untuk akhir sekali."],
  ["Charlie", "The volunteer who brushes me sings the same song every Sunday. I know exactly when to roll over.", "Sukarelawan yang menyikat bulu saya menyanyi lagu yang sama setiap Ahad. Saya tahu bila perlu berguling."],
  ["Salji", "One eye is blue and one is green. Both are watching the moth on the other side of the screen.", "Sebelah mata saya biru, sebelah lagi hijau. Dua-dua sedang memerhati rama-rama malam di balik jaring tingkap."],
  ["Coconut", "I was shy about the car. We started by sitting in it together, engine off, sharing a very long cuddle.", "Dulu saya takut naik kereta. Mula-mula kami duduk berpelukan lama di dalamnya dengan enjin dimatikan."],
  ["Ais", "I watch the ice cubes turn to water in a glass. Someone has to keep track of where they go.", "Saya tengok ais dalam gelas perlahan-lahan cair. Mesti ada yang perhatikan ke mana ais itu hilang."],
  ["Snowy", "When I hear the cupboard open, I bring my blanket. That’s where the clean covers live on laundry day.", "Bila dengar almari dibuka, saya bawa selimut. Di situlah sarung bersih disimpan selepas dibasuh."],
  ["Pearl", "I used to eat only when the room was empty. Now I like a little company with my supper.", "Dulu saya cuma makan bila bilik kosong. Sekarang saya suka berteman waktu makan malam."],
  ["Ollin", "My nose goes up when the evening breeze arrives. There’s a whole neighbourhood to smell from this porch.", "Saya angkat hidung bila angin petang bertiup. Dari anjung ini saya boleh hidu bau seluruh kejiranan."],
  ["Mimi", "I found a spot between two cushions that fits me perfectly. You’ll know I’m there by the little pink nose.", "Saya jumpa ruang di antara dua kusyen yang muat-muat untuk saya. Cari hidung merah jambu kecil, itulah saya."],
  ["Finn", "When someone comes in for the last check of the night, I wag my tail once. That’s my goodnight.", "Bila penjaga datang buat pemeriksaan terakhir waktu malam, saya kibaskan ekor sekali. Begitulah cara saya ucap selamat malam."]
]
export const names=profiles.map(row=>row[0])
export function story(id,bm){ return profiles[id][bm?2:1] }

// Each block visits every row and column of this 8-by-8 contact sheet.
export function order(phase) {
  if (!Number.isInteger(phase) || phase < 0 || phase > 63) {
    throw new RangeError('Expected an integer phase from 0 to 63');
  }
  const rowStart = phase >> 3, columnStart = phase % 8;
  return Array.from({length: 64}, (_, position) => {
    const block = position >> 3, slot = position % 8;
    // Reverse three bits to spread the first four portraits across rows.
    const spread = ((slot & 1) << 2) | (slot & 2) | (slot >> 2);
    const row = (rowStart + block + spread) % 8;
    const column = (columnStart + slot) % 8;
    return 8 * row + column;
  });
}
