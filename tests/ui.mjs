import {initial} from '../src/state.ts'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile} from 'node:fs/promises'
await mkdir('screenshots',{recursive:true})
async function scenario(engine,width,height) {
  const browser=await engine.launch()
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<700})
  const page=await context.newPage()
  page.setDefaultTimeout(20000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  const el=selector=>page.locator(selector)
  const shot=async name=>{
    const path=`screenshots/${engine.name()}-${width}-${name}.png`
    await page.screenshot({path,fullPage:true})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' melebihi lebar layar')
  }
  try{
    const teacher='guru'+Date.now()
    const student='murid'+Date.now()
    const password='belajar-ruang-guru'
    execFileSync('node',['scripts/teacher.mjs',teacher],{env:{...process.env,RAISA_PASSWORD:password}})
    async function login(name,pass){
      await page.goto('http://localhost:3000/')
      assert.equal(await page.title(),'SIMA')
      await el('[name=username]').fill(name)
      await el('[name=password]').fill(pass)
      await click('Masuk')
    }
    await login(teacher,password)
    await page.getByText('Tambah murid',{exact:true}).waitFor()
    await page.goto('http://localhost:3000/murid')
    await el('.roster').waitFor()
    assert.equal(await el('.room').count(),0)
    assert.ok(!(await el('main').innerText()).includes('Kode kelas'))
    await shot('guru')
    await el('[name=name]').fill('Budi Saputra')
    await el('[name=username]').fill(student)
    await click('Buat akun murid')
    const temporary=await el('code').innerText()
    assert.match(temporary,/^SIMA-/)
    await page.getByRole('link',{name:'Pengaturan'}).click()
    await click('Bank soal')
    await click('Tambah soal')
    await el('dialog [name=prompt]').fill('Soal uji sementara')
    await el('dialog [name=option]').nth(0).fill('Benar')
    await el('dialog [name=option]').nth(1).fill('Salah')
    await el('dialog [name=correct]').first().check()
    await el('dialog [name=correctFeedback]').fill('Kamu memahami contoh.')
    await el('dialog [name=wrongFeedback]').fill('Baca contoh kembali.')
    await shot('penyunting')
    await click('Simpan soal')
    await el('.editrow').filter({hasText:'Soal uji sementara'}).getByRole('button',{name:'Edit soal'}).click()
    assert.equal(await el('dialog [name=correctFeedback]').inputValue(),'Kamu memahami contoh.')
    assert.equal(await el('dialog [name=wrongFeedback]').inputValue(),'Baca contoh kembali.')
    await el('dialog [name=kind]').selectOption('text')
    await el('dialog [name=keys]').fill('SQL')
    await click('Simpan soal')
    await el('.editrow').filter({hasText:'Soal uji sementara'}).getByRole('button',{name:'Hapus soal'}).click()
    await page.locator('dialog').getByRole('button',{name:'Hapus soal'}).click()
    assert.equal(await page.getByText(/Soal uji sementara/).count(),0)
    const positive='Kamu dapat memilih perintah instalasi.'
    const negative='Periksa lagi fungsi penyunting berkas.'
    for(const [index,yes,no] of [[0,positive,'Tinjau fungsi pengelola paket.'],[1,'Kamu mengenali penyunting.',negative],[2,'Kamu bisa menguji situs.','Ulangi pengujian klien.']]){
      await el('.editrow').nth(index).getByRole('button',{name:'Edit soal'}).click()
      await el('dialog [name=correctFeedback]').fill(yes)
      await el('dialog [name=wrongFeedback]').fill(no)
      await click('Simpan soal')
    }
    await click('Penilaian')
    await el('input[name=pass]').fill('85')
    await click('Simpan perubahan')
    await el('.tabs').getByText('Pohon keputusan').click()
    await el('#treeLesson').selectOption('1')
    await el('.tree-list button').nth(1).click()
    assert.equal(await el('.branches section').count(),2)
    assert.match(await el('.node-prompt').innerText(),/2 dari 10/i)
    await el('#treeLesson').selectOption('0')
    await click('Simpan tujuan')
    await shot('pohon')
    await click('Data & tema')
    const pending=page.waitForEvent('download')
    await click('Ekspor cadangan')
    const data=await readFile(await (await pending).path())
    assert.equal(JSON.parse(data).config.policy.pass,85)
    await el('#sync:text-is("Tersimpan")').waitFor()
    await click('Keluar')
    await el('[name=password]').waitFor()
    await login(student,temporary)
    await el('[name=new]').fill('murid-belajar-123')
    await el('[name=repeat]').fill('murid-belajar-123')
    await click('Simpan kata sandi')
    await page.getByText('Riwayat hasil').waitFor()
    await page.goto('http://localhost:3000/?view=results')
    await page.getByText('Riwayat hasil').waitFor()
    assert.equal(await el('[name=code]').count(),0)
    assert.equal(await el('.roster').count(),0)
    assert.equal(await page.getByRole('button',{name:'Kerjakan soal'}).count(),0)
    await shot('modul')
    const openReading=page.getByRole('link',{name:'Baca materi',exact:true})
    assert.equal(await openReading.count(),4)
    for(const index of [1,2,3,0]){
      await openReading.nth(index).click()
      await el('article.reading').waitFor()
      assert.ok(await el('.chapter').count()>=6)
      assert.ok((await el('article.reading').innerText()).includes('Hlm. PDF')||(await el('article.reading').innerText()).includes('hlm. PDF'))
      await el('.contents a').first().click()
      if(index===2)await shot('bacaan')
      if(index!==0)await page.getByText('Kembali ke daftar materi').click()
    }
    await click('Kerjakan soal')
    await el('fieldset').first().waitFor()
    assert.equal(await el('fieldset').count(),10)
    await el('[name=q-d2]').fill('salah')
    for(const group of await el('fieldset').all()){
      const options=group.locator('input[type=radio]')
      if(await options.count())await options.first().check()
    }
    await click('Kirim jawaban')
    await page.getByText('Jalur pohon keputusan').last().waitFor()
    await page.getByText(/Batas tuntas 85/).last().waitFor()
    await page.getByRole('heading',{name:'Menyunting konfigurasi dengan nano',exact:true}).waitFor()
    const path=await el('.branch-path').innerText()
    assert.ok(path.includes(positive)&&path.includes(negative))
    assert.ok(!path.includes('Kamu bisa menguji situs.'))
    assert.equal(await page.getByText('Kamu mengenali penyunting.',{exact:true}).count(),0)
    await el('details').nth(2).locator('summary').click()
    await page.getByText('Kamu bisa menguji situs.',{exact:true}).waitFor()
    await shot('murid')
    const resultUrl=page.url()
    await page.getByRole('heading',{name:'Kemampuan Rendah'}).waitFor()
    const high=width===390
    const submissions=width===1280?3:high?2:1
    for(let i=2;i<=submissions;i++){
      await page.getByText('Baca kembali sebelum mengulang').click()
      await page.getByText('Saya sudah belajar ulang').waitFor()
      assert.equal(await page.getByRole('button',{name:'Kerjakan soal'}).count(),0)
      await click('Saya sudah belajar ulang')
      await click('Kerjakan soal')
      for(const q of initial.config.course.lessons[0].questions){
        const input=el('[name=q-'+q.id+']')
        if(q.kind==='text')await input.fill(high?q.keys[0]:'salah')
        else await input.nth(high?q.options.indexOf(q.keys[0]):0).check()
      }
      await click('Kirim jawaban')
      await page.getByText('Percobaan '+i+' dari 3',{exact:false}).waitFor()
      await page.getByRole('heading',{name:high?'Kemampuan Tinggi':'Kemampuan Rendah'}).waitFor()
    }
    if(submissions>1){
      await page.getByText('Baca kembali materi',{exact:true}).click()
      await page.getByText(high?/Evaluasi selesai/:/Tiga percobaan sudah digunakan/).waitFor()
      assert.equal(await page.getByRole('button',{name:'Kerjakan soal'}).count(),0)
    }
    const analysis=page.getByRole('link',{name:'Analisis',exact:true})
    await analysis.click()
    await el('.analysis-chart canvas').waitFor()
    assert.equal(await el('.analysis-modules li').count(),4)
    assert.equal(await el('.study-priorities article').count(),high?0:1)
    if(!high)assert.equal(await el('.study-priorities h3').innerText(),'Menyunting konfigurasi dengan nano')
    await shot('analisis')
    await page.getByRole('link',{name:'Riwayat',exact:true}).click()
    await click('Reset progres')
    const confirm=page.getByRole('button',{name:'Konfirmasi reset'})
    assert.ok(await confirm.isDisabled())
    await el('[name=confirmation]').fill('reset')
    assert.ok(await confirm.isDisabled())
    await click('Batal')
    assert.equal(await el('.timeline a').count(),submissions)
    await click('Reset progres')
    await el('[name=confirmation]').fill('RESET')
    await confirm.click()
    await page.getByText('Belum ada hasil',{exact:true}).waitFor()
    await analysis.click()
    await page.getByText('Belum ada hasil evaluasi').waitFor()
    assert.equal(await el('.analysis-chart').count(),0)
    await page.goto(resultUrl)
    assert.equal(await el('.branch-path').count(),0)
    await page.getByText('0 dari 4 modul sudah dikerjakan').waitFor()
    if(engine.name()==='chromium'){
      for(const [index,l] of initial.config.course.lessons.entries()){
        await page.goto('http://localhost:3000/murid?lesson='+l.id)
        await click('Kerjakan soal')
        for(const [i,q] of l.questions.entries()){
          const right=i<[9,6,3,10][index]
          const input=el('[name=q-'+q.id+']')
          if(q.kind==='text')await input.fill(right?q.keys[0]:'salah')
          else await input.nth(q.options.findIndex(o=>q.keys.includes(o)===right)).check()
        }
        await click('Kirim jawaban')
        await page.getByText('Jalur pohon keputusan').waitFor()
      }
      await analysis.click()
      await el('.study-priorities article').first().waitFor()
      assert.equal(await el('.study-priorities article').count(),3)
      assert.match(await el('.study-priorities article').first().innerText(),/Modul 3/)
      await page.waitForFunction(()=>document.querySelector('canvas')?.width>0 && !!document.querySelector('canvas')?.style.height)
      await shot('analisis-lengkap')
    }
    await click('Keluar')
    await el('[name=password]').waitFor()
    await login(teacher,password)
    await page.getByRole('link',{name:'Hasil Belajar'}).click()
    await page.getByText('Budi Saputra',{exact:true}).waitFor()
    await el('summary').last().click()
    await page.getByText('Jalur pohon keputusan').last().waitFor()
    await page.getByText(/Batas tuntas 85/).last().waitFor()
    assert.match(await el('main').innerText(),/Menyunting konfigurasi dengan nano/)
    assert.equal(await el('.branch-path').last().innerText(),path)
    await shot('hasil-guru')
    assert.deepEqual(errors,[])
    console.log(engine.name(),width,height,'lulus')
  }catch(e){
    console.error(errors,await page.locator('body').innerText().then(t=>t.slice(-1200)))
    await page.screenshot({path:'screenshots/kegagalan.png'})
    throw e
  }finally{await browser.close()}
}
for(const [engine,w,h] of [[chromium,1280,800],[chromium,390,844],[webkit,1024,680],[webkit,360,760]]) {
    await scenario(engine,w,h)
  }

