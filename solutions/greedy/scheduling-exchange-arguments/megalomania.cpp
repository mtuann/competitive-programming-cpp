// AtCoder ABC131 D - Megalomania
// https://atcoder.jp/contests/abc131/tasks/abc131_d
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/scheduling-exchange-arguments/
// n jobs, job i takes A_i time and must be finished by time B_i; one job at a time, starting at time 0.
// Earliest deadline first minimises the maximum lateness, so all jobs fit iff they fit in deadline order.
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<long long, long long>> job(n);  // (deadline B, time A)
    for (auto &[b, a] : job) cin >> a >> b;
    sort(job.begin(), job.end());               // earliest deadline first
    long long t = 0;                            // up to 2e5 * 1e9: long long
    bool ok = true;
    for (auto [b, a] : job) {
        t += a;
        if (t > b) ok = false;                  // finishing exactly at b is on time
    }
    cout << (ok ? "Yes" : "No") << '\n';
    return 0;
}
