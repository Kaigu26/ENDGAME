import {initial,S,dayKey,start} from './model'
export function original(){
 const p=initial(S)
 p.name='Sample learner';p.goal='Practice plan';p.end='2024-11-15';p.jobs=60
 const dates:[number,string,number,number][]=[[2,'Workshop',5,180],[3,'Conference',2,360],[4,'Travel',12,120],[9,'Team event',0,540],[10,'Travel',4,240],[23,'Light revision',6,0]]
 p.special=dates.map(([d,note,h,social])=>({date:dayKey(start(d)),note,study:h*60,social,rest:false,holiday:false}))
 return p
}
