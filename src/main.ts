import type { Mahasiswa } from "./models/Mahasiswa";
import { Database } from "./db/Database";
import { MahasiswaRepository } from "./db/MahasiswaRepository";
function requireElement<T extends HTMLElement>(
  id: string,
  elementType: { new(): T },
): T {
  const element = document.getElementById(id);
  if (!(element instanceof elementType)) {
    throw new Error(`Elemen #${id} tidak ditemukan di index.html`);
  }
  return element;
}
const form = requireElement("form-mahasiswa", HTMLFormElement);
const tbody = requireElement("table-body", HTMLTableSectionElement);
const editId = requireElement("edit-id", HTMLInputElement);
const inputNim = requireElement("nim", HTMLInputElement);
const inputNama = requireElement("nama", HTMLInputElement);
const inputJurusan = requireElement("jurusan", HTMLInputElement);
const inputAngkatan = requireElement("angkatan", HTMLInputElement);
const inputIpk = requireElement("ipk", HTMLInputElement);
const inputSearch = requireElement("search-nim", HTMLInputElement);
let repo: MahasiswaRepository;
async function initApp(): Promise<void> {
  const db = await Database.getInstance();
  repo = new MahasiswaRepository(db);
  await loadTable();

  // Event Delegation for Edit & Delete buttons
  tbody.addEventListener("click", async (e: MouseEvent) => {
    const target = e.target as HTMLElement;

    const editBtn = target.closest<HTMLButtonElement>(".btn-edit");
    if (editBtn && tbody.contains(editBtn)) {
      fillFormFromButton(editBtn);
      return;
    }

    const deleteBtn = target.closest<HTMLButtonElement>(".btn-delete");
    if (deleteBtn && tbody.contains(deleteBtn)) {
      await handleDelete(deleteBtn);
      return;
    }
  });

  // Dynamic Search by NIM
  inputSearch.addEventListener("input", async () => {
    await refreshTable();
  });
}
async function refreshTable(): Promise<void> {
  const query = inputSearch.value.trim();
  if (query === "") {
    await loadTable();
  } else {
    const searchResult = await repo.searchByNim(query);
    await loadTable(searchResult);
  }
}
function fillFormFromButton(button: HTMLButtonElement): void {
  editId.value = button.dataset.id ?? "";
  inputNim.value = button.dataset.nim ?? "";
  inputNama.value = button.dataset.nama ?? "";
  inputJurusan.value = button.dataset.jurusan ?? "";
  inputAngkatan.value = button.dataset.angkatan ?? "";
  inputIpk.value = button.dataset.ipk ?? "";
}
async function handleDelete(button: HTMLButtonElement): Promise<void> {
  const id = Number(button.dataset.id);
  if (Number.isNaN(id)) {
    alert("Data mahasiswa gagal dihapus: ID tidak valid.");
    return;
  }
  try {
    const deleted = await repo.delete(id);
    if (!deleted) {
      alert("Data tidak ditemukan atau sudah terhapus.");
      return;
    }
    resetForm();
    await refreshTable();
    alert("Data berhasil dihapus.");
  } catch (error) {
    console.error("Gagal menghapus mahasiswa:", error);
    alert("Terjadi error saat menghapus data. Cek console.");
  }
}
async function loadTable(data?: Mahasiswa[]): Promise<void> {
  const listData = data ?? (await repo.findAll());
  tbody.innerHTML = listData
    .map(
      (m: Mahasiswa) => `
<tr>
<td>${m.nim}</td>
<td>${m.nama}</td>
<td>${m.jurusan}</td>
<td>${m.angkatan}</td>
<td>${m.ipk !== undefined ? m.ipk.toFixed(2) : "0.00"}</td>
<td>
<button type="button" class="btn-edit"
data-id="${m.id}" data-nim="${m.nim}" data-nama="${m.nama}"
data-jurusan="${m.jurusan}" data-angkatan="${m.angkatan}" data-ipk="${m.ipk ?? 0}">Edit</button>
<button type="button" class="btn-delete" data-id="${m.id}">Hapus</button>
</td>
</tr>
`,
    )
    .join("");
}
form.addEventListener("submit", async (e: SubmitEvent) => {
  e.preventDefault();

  const angkatanVal = inputAngkatan.value.trim();
  if (angkatanVal === "") {
    alert("Angkatan tidak boleh kosong!");
    return;
  }
  const angkatanNum = Number(angkatanVal);
  if (isNaN(angkatanNum) || !Number.isInteger(angkatanNum)) {
    alert("Angkatan harus berupa angka bulat yang valid!");
    return;
  }

  const ipkVal = inputIpk.value.trim();
  const ipkNum = Number(ipkVal);
  if (isNaN(ipkNum) || ipkNum < 0 || ipkNum > 4) {
    alert("IPK harus berupa angka valid di antara 0.00 dan 4.00!");
    return;
  }

  const payload: Omit<Mahasiswa, "id"> = {
    nim: inputNim.value,
    nama: inputNama.value,
    jurusan: inputJurusan.value,
    angkatan: angkatanNum,
    ipk: ipkNum,
  };
  editId.value
    ? await repo.update(Number(editId.value), payload)
    : await repo.insert(payload);
  resetForm();
  await refreshTable();
});
function resetForm(): void {
  form.reset();
  editId.value = "";
}
document.getElementById("btn-clear")!.onclick = resetForm;
initApp();