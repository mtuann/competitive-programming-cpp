// Template: cuckoo hash map (two tables, two hash functions, worst-case O(1) lookup)
// Use when lookups must cost at most two probes (static or read-heavy dictionaries), or to study cuckoo hashing;
// for ordinary contest use, unordered_map with SplitMixHash is shorter.
// Assumes: 64-bit integer keys; two tables of m slots each, slot index = splitmix64(key ^ seed_t) mod m
//          (0-based); at most 4m/5 keys in 2m slots (load <= 0.4), else the tables double.
// Exposes: CuckooHash(): find(key) -> pointer or nullptr (two probes), assign(key, value), erase(key) -> bool, size().
// Complexity: find and erase O(1) worst case; assign O(1) expected amortized (an insert may kick keys
//             along a path of at most MAX_KICKS slots; a failure rebuilds with new seeds). Memory: 2m slots.
// Main trap: the kick loop must be bounded, a cycle of kicks never ends; then rebuild with new seeds.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/hash-tables-universal-perfect/

#include <cstdint>
#include <iostream>
#include <random>
#include <utility>
#include <vector>

using namespace std;

struct CuckooHash {
    struct Slot {
        long long key = 0, value = 0;
        bool used = false;
    };
    size_t m;                 // slots per table
    vector<Slot> t[2];        // the two tables
    uint64_t seed[2];
    size_t n = 0;
    mt19937_64 rng{12345};    // seeds for the hash functions (fixed here so runs are reproducible)
    static const int MAX_KICKS = 64;

    explicit CuckooHash(size_t m = 8) : m(m) {
        t[0].assign(m, {});
        t[1].assign(m, {});
        seed[0] = rng(), seed[1] = rng();
    }

    static uint64_t splitmix64(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t pos(int side, long long key) const { return splitmix64((uint64_t)key ^ seed[side]) % m; }
    size_t size() const { return n; }

    long long *find(long long key) {
        for (int s = 0; s < 2; ++s) {
            Slot &x = t[s][pos(s, key)];
            if (x.used && x.key == key) return &x.value;
        }
        return nullptr;
    }

    bool erase(long long key) {
        for (int s = 0; s < 2; ++s) {
            Slot &x = t[s][pos(s, key)];
            if (x.used && x.key == key) {
                x.used = false;
                --n;
                return true;
            }
        }
        return false;
    }

    void assign(long long key, long long value) {
        if (long long *p = find(key)) {
            *p = value;
            return;
        }
        if (5 * (n + 1) > 4 * m) rebuild(2 * m);  // keep load <= 0.4 of the 2m slots
        Slot cur{key, value, true};
        while (!place(cur)) rebuild(m);  // a kick path too long: new seeds, same size
        ++n;
    }

private:
    // Puts cur in its slot in table 0; the old occupant moves to its slot in table 1, and so on.
    // Returns false (with cur = the key left homeless) after MAX_KICKS moves.
    bool place(Slot &cur) {
        int side = 0;
        for (int kick = 0; kick < MAX_KICKS; ++kick) {
            Slot &x = t[side][pos(side, cur.key)];
            if (!x.used) {
                x = cur;
                return true;
            }
            swap(x, cur);  // kick the occupant out; it tries its other table
            side ^= 1;
        }
        return false;
    }

    void rebuild(size_t newM) {
        vector<Slot> all;
        for (int s = 0; s < 2; ++s)
            for (Slot &x : t[s])
                if (x.used) all.push_back(x);
        for (;;) {
            m = newM;
            t[0].assign(m, {});
            t[1].assign(m, {});
            seed[0] = rng(), seed[1] = rng();
            bool ok = true;
            for (Slot x : all)
                if (!place(x)) {
                    ok = false;
                    break;
                }
            if (ok) return;
        }
    }
};

int main() {
    CuckooHash h;
    for (long long k = 1; k <= 20; ++k) h.assign(k * 1000003, k);
    h.erase(5 * 1000003);
    cout << h.size() << ' ' << *h.find(7 * 1000003) << ' ' << (h.find(5 * 1000003) == nullptr) << '\n';  // 19 7 1
    return 0;
}
