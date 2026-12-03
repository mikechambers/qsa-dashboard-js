/* MIT License
 *
 * Copyright (c) 2026 Mike Chambers
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

//the QSOs kept between visits, in IndexedDB. Each is saved as its ADIF fields
//(see Qso), keyed by its id, so an import only writes the QSOs it adds

import { QSO_DB_NAME } from "@/consts/config";

const STORE = "qsos";

let opening;

//the database, opened once
const openDb = () =>
    (opening ??= new Promise((resolve, reject) => {
        const request = indexedDB.open(QSO_DB_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    }).catch((error) => {
        //so a later call can try again
        opening = undefined;
        throw error;
    }));

//runs work on the store, resolving with result() once the transaction has
//finished, so that nothing is taken as saved until it is
async function transact(mode, work) {
    const db = await openDb();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const result = work(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(result?.result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}

//the ADIF fields of every saved QSO, in no particular order
export const readSavedQsos = () =>
    transact("readonly", (store) => store.getAll());

//saves QSOs, all or none
export const addSavedQsos = (qsos) =>
    qsos.length
        ? transact("readwrite", (store) => {
              for (const qso of qsos) store.put(qso.adif, qso.id);
          })
        : Promise.resolve();

export const clearSavedQsos = () =>
    transact("readwrite", (store) => {
        store.clear();
    });
