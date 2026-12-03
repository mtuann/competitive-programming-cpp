// Stress test: ordered_set<int> and OrderedMultiset<int> vs a sorted std::vector, on random operations.
// Needs GCC (PBDS); run_cpp_tests.py skips it under clang.
#define main template_demo_main
#include "pbds-ordered-set.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>
#include <vector>

int main() {
    mt19937_64 rng(2026);
    // edge cases: empty set, k out of range, the page's worked example
    {
        ordered_set<int> s;
        assert(s.order_of_key(5) == 0 && s.find_by_order(0) == s.end());
        for (int x : {41, 20, 65, 11, 29, 50, 91, 32, 72, 99}) s.insert(x);
        assert(*s.find_by_order(5) == 50);           // worked example: k = 5 (0-based) is 50
        assert(s.order_of_key(70) == 7);             // 11 20 29 32 41 50 65 < 70
        assert(s.order_of_key(11) == 0 && s.order_of_key(100) == 10);
        assert(s.find_by_order(10) == s.end());      // k = size: end(), never dereference
        s.insert(50);                                // set: duplicate ignored
        assert(s.size() == 10);
        s.erase(50);
        assert(*s.find_by_order(5) == 65 && s.order_of_key(70) == 6);
        s.erase(1234);                               // absent: no change
        assert(s.size() == 9);
    }
    {
        OrderedMultiset<int> m;
        int out = -1;
        assert(m.empty() && !m.erase_one(3) && !m.kth_value(0, out) && m.count_in_range(1, 0) == 0);
        for (int x : {5, 2, 5, 7, 5}) m.insert(x);
        assert(m.count_less(5) == 1 && m.count_leq(5) == 4 && m.count_value(5) == 3);
        assert(m.kth_value(3, out) && out == 5 && m.kth_value(4, out) && out == 7 && !m.kth_value(5, out));
        assert(m.erase_one(5) && m.count_value(5) == 2 && m.size() == 4);
        assert(m.count_in_range(3, 6) == 2);
    }
    // random: values in a small range so duplicates and absent erases are frequent
    for (int round = 0; round < 300; ++round) {
        ordered_set<int> s;
        OrderedMultiset<int> m;
        vector<int> vs, vm;  // sorted; vs unique
        int hi = 1 + (int)(rng() % 30);
        for (int step = 0; step < 200; ++step) {
            int x = (int)(rng() % (hi + 1)) - hi / 3;
            int op = (int)(rng() % 6);
            if (op == 0) {
                s.insert(x);
                if (!binary_search(vs.begin(), vs.end(), x)) vs.insert(lower_bound(vs.begin(), vs.end(), x), x);
                m.insert(x);
                vm.insert(lower_bound(vm.begin(), vm.end(), x), x);
            } else if (op == 1) {
                s.erase(x);
                auto it = lower_bound(vs.begin(), vs.end(), x);
                if (it != vs.end() && *it == x) vs.erase(it);
                auto jt = lower_bound(vm.begin(), vm.end(), x);
                bool present = jt != vm.end() && *jt == x;
                assert(m.erase_one(x) == present);
                if (present) vm.erase(jt);
            } else {
                assert((int)s.size() == (int)vs.size() && m.size() == (int)vm.size());
                assert((int)s.order_of_key(x) == (int)(lower_bound(vs.begin(), vs.end(), x) - vs.begin()));
                assert(m.count_less(x) == (int)(lower_bound(vm.begin(), vm.end(), x) - vm.begin()));
                assert(m.count_leq(x) == (int)(upper_bound(vm.begin(), vm.end(), x) - vm.begin()));
                int y = x + (int)(rng() % 5);
                int brute = (int)(upper_bound(vm.begin(), vm.end(), y) - lower_bound(vm.begin(), vm.end(), x));
                assert(m.count_in_range(x, y) == brute);
                int k = (int)(rng() % (vs.size() + 2));
                auto it = s.find_by_order(k);
                if (k < (int)vs.size()) assert(it != s.end() && *it == vs[k]);
                else assert(it == s.end());
                int got = 0;
                int km = (int)(rng() % (vm.size() + 2));
                bool ok = m.kth_value(km, got);
                assert(ok == (km < (int)vm.size()));
                if (ok) assert(got == vm[km]);
            }
        }
    }
    cout << "pbds-ordered-set: all tests passed\n";
    return 0;
}
