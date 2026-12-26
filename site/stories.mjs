export const names='Kopi Milo Luna Scout Arang Jet Inky Bean Abu Bobo Pepper Juno Miso Dobby Suri Koko Kaya Roti Ciku Benji Teh Rio Nala Rusty Bijan Pippin Awan Teddy Merah Bingo Lily Pongo Chia Bruno Remy Momo Tofu Waffle Poppy Ollie Oyen Simba Kiki Archie Yuzu Maple Honey Biscuit Soya Mochi Bunga Lucky Jiji Churro Madu Charlie Salji Coconut Ais Snowy Pearl Ollin Mimi Finn'.split(' ')
const quirks=[
 ['I nap on warm laundry','Saya suka tidur di atas kain yang baru dijemur'],
 ['I greet every visitor','Saya menyambut setiap tetamu'],
 ['I follow my foster family around','Saya ikut keluarga angkat ke mana-mana'],
 ['I like listening to stories','Saya suka mendengar cerita'],
 ['I sit beside the window at sunrise','Saya duduk di tepi tingkap waktu matahari terbit'],
 ['I bring my toy to breakfast','Saya bawa mainan ke meja sarapan'],
 ['I hide when the rain starts','Saya menyorok apabila hujan turun'],
 ['I fall asleep to quiet music','Saya tertidur apabila terdengar muzik lembut']
]
const wishes=[
 ['a sunny spot to stretch out','tempat yang cerah untuk berehat'],
 ['someone who knows my favourite game','teman yang tahu permainan kegemaran saya'],
 ['a blanket to call my own','selimut saya sendiri'],
 ['a patient family who will let me settle in','keluarga penyabar yang memberi saya masa'],
 ['a best friend for afternoon naps','kawan untuk tidur siang bersama'],
 ['a quiet home with room to play','rumah yang tenang dengan ruang bermain'],
 ['a cosy corner by your desk','sudut selesa di sisi meja anda'],
 ['someone to share lazy weekends with','teman untuk bersantai pada hujung minggu']
]
export function story(id,bm){
 const a=quirks[(id*3+(id>>3))%8][+bm], b=wishes[(id>>3)*5%8][+bm]
 return a+(bm?'. Saya impikan ':'. I dream of ')+b+'.'
}
