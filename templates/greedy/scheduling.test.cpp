// Stress test: edf_order / max_lateness against every permutation (n <= 7), moore_hodgson against every
// subset (n <= 10), min_rooms against a direct count of overlaps; plus the page's worked examples.
#define main template_demo_main
#include "scheduling.cpp"
#undef main

#include <cassert>
#include <random>

long long best_lateness(const vector<Job> &jobs) {
    vector<int> p(jobs.size());
    iota(p.begin(), p.end(), 0);
    long long best = LLONG_MAX;
    do best = min(best, max_lateness(jobs, p));
    while (next_permutation(p.begin(), p.end()));
    return best;
}

int best_on_time(const vector<Job> &jobs) {
    int n = jobs.size(), best = 0;
    for (int m = 0; m < (1 << n); ++m) {
        vector<Job> s;
        for (int i = 0; i < n; ++i)
            if (m >> i & 1) s.push_back(jobs[i]);
        if (s.empty() || max_lateness(s, edf_order(s)) <= 0) best = max(best, (int)s.size());  // EDF decides feasibility
    }
    return best;
}

int brute_rooms(const vector<pair<long long, long long>> &iv) {
    int best = 0;
    for (long long t = 0; t <= 40; ++t) {
        int c = 0;
        for (auto [a, b] : iv) c += a <= t && t < b;
        best = max(best, c);
    }
    return best;
}

int main() {
    mt19937 rng(2026);
    auto R = [&](int lo, int hi) { return (int)(rng() % (hi - lo + 1)) + lo; };
    for (int it = 0; it < 3000; ++it) {
        int n = R(1, 7);
        vector<Job> jobs(n);
        for (auto &j : jobs) j = {R(1, 6), R(1, 20)};
        long long e = max_lateness(jobs, edf_order(jobs));
        assert(e == best_lateness(jobs));
        if (n <= 10) {
            vector<int> s = moore_hodgson(jobs);
            assert((int)s.size() == best_on_time(jobs));
            vector<Job> kept;
            for (int i : s) kept.push_back(jobs[i]);
            assert(kept.empty() || max_lateness(kept, vector<int>([&] { vector<int> v(kept.size()); iota(v.begin(), v.end(), 0); return v; }())) <= 0);
        }
        vector<pair<long long, long long>> iv(R(1, 8));
        for (auto &[a, b] : iv) a = R(0, 30), b = a + R(1, 8);
        assert(min_rooms(iv) == brute_rooms(iv));
    }
    // larger Moore-Hodgson cases against subsets (n = 10)
    for (int it = 0; it < 300; ++it) {
        vector<Job> jobs(10);
        for (auto &j : jobs) j = {R(1, 9), R(1, 30)};
        assert((int)moore_hodgson(jobs).size() == best_on_time(jobs));
    }
    // page examples
    vector<Job> ex = {{2, 4}, {1, 9}, {1, 8}, {4, 9}, {3, 12}};
    assert((edf_order(ex) == vector<int>{0, 2, 1, 3, 4}));
    assert(max_lateness(ex, edf_order(ex)) == -1);
    vector<Job> no = {{334, 1000}, {334, 1000}, {334, 1000}};
    assert(max_lateness(no, edf_order(no)) == 2);
    vector<Job> slack = {{3, 4}, {1, 3}};  // least slack first fails, EDF succeeds
    assert(max_lateness(slack, {0, 1}) == 1 && max_lateness(slack, edf_order(slack)) == 0);
    vector<Job> spt = {{1, 10}, {5, 5}};   // shortest first fails, EDF succeeds
    assert(max_lateness(spt, {0, 1}) == 1 && max_lateness(spt, edf_order(spt)) == 0);
    vector<Job> mh = {{4, 4}, {2, 5}, {2, 6}, {1, 6}, {3, 9}};
    assert((moore_hodgson(mh) == vector<int>{1, 2, 3, 4}));
    assert(min_rooms({{1, 4}, {2, 5}, {4, 7}, {5, 6}}) == 2);
    assert(min_rooms({}) == 0);
    vector<Job> big(200000, Job{1000000000, 1000000000LL * 200000});
    assert(max_lateness(big, edf_order(big)) == 0);  // overflows int, fits long long
    cout << "scheduling: all tests passed\n";
    return 0;
}
