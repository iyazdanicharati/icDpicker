/* ICDPicker – Auto‑Init on All <input data-jalali> */

(function () {

    const STYLE = `
.icdp-container {
    position: absolute;
    background: #fff;
    border: 1px solid #aaa;
    padding: 4px;
    width: 210px;
    display: none;
    z-index: 99999;
    font-family: inherit;
}
.icdp-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 4px;
    font-size: 13px;
    user-select: none;
}
.icdp-btn { cursor: pointer; padding: 0 4px; }
.icdp-btn:hover { background: #eee; }
.icdp-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    font-size: 13px;
}
.icdp-weekday { font-weight: bold; padding: 2px 0; }
.icdp-day { padding: 2px 0; cursor: pointer; }
.icdp-day:hover { background: #ddd; }
.icdp-today { background: #cce5ff; }
`;

    const style = document.createElement("style");
    style.textContent = STYLE;
    document.head.appendChild(style);


    function toJalali(gy, gm, gd) {
        gy = parseInt(gy); gm = parseInt(gm); gd = parseInt(gd);

        let g_day_no =
            365 * (gy - 1600) +
            Math.floor((gy - 1600 + 3) / 4) -
            Math.floor((gy - 1600 + 99) / 100) +
            Math.floor((gy - 1600 + 399) / 400);

        const g_md = [
            31,
            ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0) ? 29 : 28,
            31, 30, 31, 30, 31, 31, 30, 31, 30, 31
        ];

        for (let i = 0; i < gm - 1; i++) g_day_no += g_md[i];
        g_day_no += gd - 1;

        let j_day_no = g_day_no - 79;
        const j_np = Math.floor(j_day_no / 12053);
        j_day_no %= 12053;

        let jy = 979 + 33 * j_np + 4 * Math.floor(j_day_no / 1461);
        j_day_no %= 1461;

        if (j_day_no >= 366) {
            jy += Math.floor((j_day_no - 1) / 365);
            j_day_no = (j_day_no - 1) % 365;
        }

        let jm, jd;
        if (j_day_no < 186) {
            jm = 1 + Math.floor(j_day_no / 31);
            jd = 1 + (j_day_no % 31);
        } else {
            j_day_no -= 186;
            jm = 7 + Math.floor(j_day_no / 30);
            jd = 1 + (j_day_no % 30);
        }

        return { jy, jm, jd };
    }

    function isLeapJalali(y) {
        return [1,5,9,13,17,22,26,30].includes(y % 33);
    }
    function monthDays(y, m) {
        return m <= 6 ? 31 : m <= 11 ? 30 : (isLeapJalali(y) ? 30 : 29);
    }


    class ICDPicker {

        constructor(selector = 'input[data-jalali]') {

            this.inputs = document.querySelectorAll(selector);
            this.box = this.createUI();
            this.activeInput = null;
            this.initInputs();
            this.listenOutside();
        }

        createUI() {
            const box = document.createElement("div");
            box.className = "icdp-container";

            box.innerHTML = `
                <div class="icdp-header">
                    <span class="icdp-btn" data-prev-y>«</span>
                    <span class="icdp-btn" data-prev-m>‹</span>
                    <span data-title></span>
                    <span class="icdp-btn" data-next-m>›</span>
                    <span class="icdp-btn" data-next-y>»</span>
                </div>
                <div class="icdp-grid">
                    <div class="icdp-weekday">ش</div>
                    <div class="icdp-weekday">ی</div>
                    <div class="icdp-weekday">د</div>
                    <div class="icdp-weekday">س</div>
                    <div class="icdp-weekday">چ</div>
                    <div class="icdp-weekday">پ</div>
                    <div class="icdp-weekday">ج</div>
                </div>
                <div class="icdp-grid" data-days></div>
            `;

            document.body.appendChild(box);

            box.querySelector("[data-prev-m]").onclick = () => {
                this.m--; if (this.m < 1) { this.m = 12; this.y--; }
                this.render();
            };
            box.querySelector("[data-next-m]").onclick = () => {
                this.m++; if (this.m > 12) { this.m = 1; this.y++; }
                this.render();
            };
            box.querySelector("[data-prev-y]").onclick = () => { this.y--; this.render(); };
            box.querySelector("[data-next-y]").onclick = () => { this.y++; this.render(); };

            return box;
        }

        initInputs() {
            this.inputs.forEach(inp => {
                inp.type = "text";
                inp.placeholder = "YYYY/MM/DD";
                inp.readOnly = true;

                inp.addEventListener("focus", () => {
                    this.activeInput = inp;

                    const r = inp.getBoundingClientRect();
                    this.box.style.left = r.left + window.scrollX + "px";
                    this.box.style.top = r.bottom + window.scrollY + "px";
                    this.box.style.display = "block";

                    const now = new Date();
                    const j = toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());

                    this.y = j.jy;
                    this.m = j.jm;
                    this.todayY = j.jy;
                    this.todayM = j.jm;
                    this.todayD = j.jd;

                    this.render();
                });
            });
        }

        render() {
            this.box.querySelector("[data-title]").textContent =
                `${this.y}/${String(this.m).padStart(2, "0")}`;

            const daysBox = this.box.querySelector("[data-days]");
            daysBox.innerHTML = "";

            const len = monthDays(this.y, this.m);

            for (let d = 1; d <= len; d++) {
                const cell = document.createElement("div");
                cell.className = "icdp-day";
                cell.textContent = d;

                if (this.y === this.todayY &&
                    this.m === this.todayM &&
                    d === this.todayD) {
                    cell.classList.add("icdp-today");
                }

                cell.onclick = () => {
                    this.activeInput.value =
                        `${this.y}/${String(this.m).padStart(2, "0")}/${String(d).padStart(2, "0")}`;
                    this.box.style.display = "none";
                };

                daysBox.appendChild(cell);
            }
        }

        listenOutside() {
            document.addEventListener("click", e => {
                if (!this.box.contains(e.target) &&
                    e.target !== this.activeInput) {
                    this.box.style.display = "none";
                }
            });
        }
    }

    window.ICDPicker = ICDPicker;

    /* AUTO INIT */
    document.addEventListener("DOMContentLoaded", () => {
        new ICDPicker(); 
    });

})();
