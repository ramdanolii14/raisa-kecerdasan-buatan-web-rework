import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile} from 'node:fs/promises'
await mkdir('screenshots',{recursive:true})
async function scenario(engine,width,height) {
  const browser=await engine.launch()
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<700})
  const page=await context.newPage()
  page.setDefaultTimeout(6000)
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
      await el('[name=username]').fill(name)
      await el('[name=password]').fill(pass)
      await click('Masuk')
    }
    await login(teacher,password)
    await page.getByText('Tambah murid',{exact:true}).waitFor()
    await page.goto('http://localhost:3000/murid')
    await el('.room').waitFor()
    assert.match(await el('.room').innerText(),/^K[0-9]{4,}$/)
    await el('[name=name]').fill('Budi Saputra')
    await el('[name=username]').fill(student)
    await click('Buat akun murid')
    const temporary=await el('code').innerText()
    assert.match(temporary,/^Raisa-/)
    await page.getByRole('link',{name:'Pengaturan'}).click()
    await click('Bank soal')
    await click('Tambah soal')
    await el('dialog [name=prompt]').fill('Soal uji sementara')
    await el('dialog [name=option]').nth(0).fill('Benar')
    await el('dialog [name=option]').nth(1).fill('Salah')
    await el('dialog [name=correct]').first().check()
    await el('dialog [name=explanation]').fill('Pembahasan uji')
    await shot('penyunting')
    await click('Simpan soal')
    await el('.editrow').filter({hasText:'Soal uji sementara'}).getByRole('button',{name:'Edit soal'}).click()
    await el('dialog [name=kind]').selectOption('text')
    await el('dialog [name=keys]').fill('SQL')
    await click('Simpan soal')
    await el('.editrow').filter({hasText:'Soal uji sementara'}).getByRole('button',{name:'Hapus soal'}).click()
    await page.locator('dialog').getByRole('button',{name:'Hapus soal'}).click()
    assert.equal(await page.getByText(/Soal uji sementara/).count(),0)
    await click('Penilaian')
    await el('input[name=pass]').fill('85')
    await click('Simpan perubahan')
    await el('.tabs').getByText('Pohon keputusan').click()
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
    await page.getByRole('button',{name:'Kerjakan soal'}).first().click()
    await el('fieldset').first().waitFor()
    assert.equal(await el('fieldset').count(),10)
    await el('[name=q-d2]').fill('salah')
    for(const group of await el('fieldset').all()){
      const options=group.locator('input[type=radio]')
      if(await options.count())await options.first().check()
    }
    await click('Kirim jawaban')
    await page.getByText('Jalur pohon keputusan').waitFor()
    await page.getByText('Menyunting konfigurasi dengan nano',{exact:true}).waitFor()
    await shot('murid')
    await click('Keluar')
    await el('[name=password]').waitFor()
    await login(teacher,password)
    await page.getByRole('link',{name:'Hasil Belajar'}).click()
    await page.getByText('Budi Saputra',{exact:true}).waitFor()
    await el('summary').first().click()
    await page.getByText('Jalur pohon keputusan').waitFor()
    assert.match(await el('main').innerText(),/Menyunting konfigurasi dengan nano/)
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

